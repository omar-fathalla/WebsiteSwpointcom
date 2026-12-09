import { createClient } from "npm:@supabase/supabase-js@2";

const PROD_ALLOWED_ORIGINS = new Set([
  "https://www.sw-point.com",
  "https://sw-point.com",
]);

const LOCALHOST_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

const VALID_TEAM_SIZES = new Set(["1-15", "16-50", "51-150", "151-500", "500+"]);
const VALID_COUNTRIES = new Set(["EG", "AE"]);
const VALID_PREFERRED_TIMES = new Set(["morning", "afternoon", "evening", "anytime"]);

const COUNTRY_LABELS: Record<string, string> = {
  EG: "مصر (Egypt)",
  AE: "الإمارات (UAE)",
};

const PREFERRED_TIME_LABELS: Record<string, string> = {
  morning: "صباحاً (9 ص – 12 ظ)",
  afternoon: "ظهراً (12 ظ – 3 ع)",
  evening: "مساءً (3 ع – 6 م)",
  anytime: "أي وقت",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EGYPT_PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
const UAE_PHONE_RE = /^(?:\+?971|0)?5[024568]\d{7}$/;

const MAX_BODY_BYTES = 16_384;
const GLOBAL_HOURLY_CAP = 100;
const PER_IP_HOURLY_CAP = 5;
const PER_EMAIL_HOURLY_CAP = 3;
const WINDOW_SECONDS = 3600;

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (PROD_ALLOWED_ORIGINS.has(origin)) return true;
  if (Deno.env.get("ALLOW_LOCALHOST_CORS") === "true" && LOCALHOST_ORIGIN_RE.test(origin)) {
    return true;
  }
  return false;
}

function buildCorsHeaders(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
    "Access-Control-Max-Age": "600",
  };
  if (origin && isAllowedOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin: string | null,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...buildCorsHeaders(origin),
      ...extraHeaders,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function normalizeOptionalString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

/**
 * Lowercase and strip plus-addressing from the local part (e.g. user+tag@domain -> user@domain)
 * so rate limiting cannot be bypassed via email aliases.
 */
function normalizeEmailForRateLimit(email: string): string {
  const lower = email.trim().toLowerCase();
  const atIndex = lower.lastIndexOf("@");
  if (atIndex <= 0) return lower;
  const local = lower.slice(0, atIndex);
  const domain = lower.slice(atIndex + 1);
  const plusIndex = local.indexOf("+");
  const cleanLocal = plusIndex >= 0 ? local.slice(0, plusIndex) : local;
  return `${cleanLocal}@${domain}`;
}

/**
 * Validate phone per selected country (Egypt or UAE), accepting local and international (+20 / +971) formats.
 */
function isValidPhoneForCountry(phone: string, country: string): boolean {
  const compact = phone.replace(/[\s\-()]/g, "");
  if (country === "EG") {
    return EGYPT_PHONE_RE.test(compact);
  }
  if (country === "AE") {
    return UAE_PHONE_RE.test(compact);
  }
  return EGYPT_PHONE_RE.test(compact) || UAE_PHONE_RE.test(compact);
}

/**
 * Extract client IP without trusting spoofable x-forwarded-for chains.
 * Prefers Cloudflare's cf-connecting-ip, then platform-set x-real-ip.
 */
function extractClientIp(req: Request): string | null {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 100);

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 100);

  return null;
}

async function verifyTurnstile(token: string, clientIp: string | null): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) {
    console.error("TURNSTILE_ENABLED is true but TURNSTILE_SECRET_KEY is not set");
    return false;
  }

  const formData = new URLSearchParams();
  formData.set("secret", secret);
  formData.set("response", token);
  if (clientIp) {
    formData.set("remoteip", clientIp);
  }

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });
    const data = await res.json().catch(() => ({}));
    return Boolean(res.ok && data?.success === true);
  } catch (err) {
    console.error("Turnstile verification request failed:", err);
    return false;
  }
}

async function sendResendEmail(
  resendApiKey: string,
  payload: {
    subject: string;
    html: string;
    replyTo?: string;
  },
): Promise<{ ok: boolean; status: number; id: string | null }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Switch Point <noreply@email.sw-point.com>",
      to: ["support@sw-point.com"],
      ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
      subject: payload.subject,
      html: payload.html,
    }),
  });

  const data = await res.json().catch(() => ({}));
  return {
    ok: res.ok,
    status: res.status,
    id: typeof data?.id === "string" ? data.id : null,
  };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");

  // Reject missing or disallowed Origin headers on both OPTIONS and POST.
  if (!origin || !isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ error: "Origin not allowed." }), {
      status: 403,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Vary": "Origin",
      },
    });
  }

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(origin) });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, origin);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "حجم الطلب أكبر من المسموح." }, 413, origin);
  }

  let payload: Record<string, unknown>;
  try {
    const rawText = await req.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: "حجم الطلب أكبر من المسموح." }, 413, origin);
    }
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "بيانات الطلب غير صالحة." }, 400, origin);
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "بيانات الطلب غير صالحة." }, 400, origin);
  }

  // Honeypot rejection.
  const honeypot = typeof payload.website === "string" ? payload.website.trim() : "";
  if (honeypot.length > 0) {
    return jsonResponse({ error: "تعذّر إرسال الطلب." }, 400, origin);
  }

  const clientIp = extractClientIp(req);

  // Optional Cloudflare Turnstile verification (off by default unless TURNSTILE_ENABLED=true).
  if (Deno.env.get("TURNSTILE_ENABLED") === "true") {
    const turnstileToken =
      typeof payload.cf_turnstile_response === "string"
        ? payload.cf_turnstile_response.trim()
        : "";
    if (!turnstileToken) {
      return jsonResponse({ error: "يرجى إتمام التحقق الأمني قبل الإرسال." }, 400, origin);
    }
    const turnstileOk = await verifyTurnstile(turnstileToken, clientIp);
    if (!turnstileOk) {
      return jsonResponse({ error: "فشل التحقق الأمني. يرجى المحاولة مرة أخرى." }, 403, origin);
    }
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const company = typeof payload.company === "string" ? payload.company.trim() : "";
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const teamSize = typeof payload.team_size === "string" ? payload.team_size.trim() : "";
  const country = typeof payload.country === "string" ? payload.country.trim().toUpperCase() : "";
  const rawPreferredTime =
    typeof payload.preferred_time === "string" ? payload.preferred_time.trim() : "";
  const preferredTime = rawPreferredTime || "anytime";

  const errors: Record<string, string> = {};

  if (name.length < 2 || name.length > 120) {
    errors.name = "يرجى إدخال الاسم الكامل (من حرفين إلى 120 حرفاً).";
  }
  if (company.length < 2 || company.length > 120) {
    errors.company = "يرجى إدخال اسم الشركة (من حرفين إلى 120 حرفاً).";
  }
  if (!VALID_COUNTRIES.has(country)) {
    errors.country = "يرجى اختيار الدولة (مصر أو الإمارات).";
  }
  if (!phone || phone.length > 30 || !isValidPhoneForCountry(phone, country)) {
    if (country === "EG") {
      errors.phone = "يرجى إدخال رقم موبايل مصري صحيح (مثال: 01211857725 أو +201211857725).";
    } else if (country === "AE") {
      errors.phone = "يرجى إدخال رقم موبايل إماراتي صحيح (مثال: 0558715615 أو +971558715615).";
    } else {
      errors.phone = "يرجى إدخال رقم هاتف صحيح لمصر أو الإمارات.";
    }
  }
  if (email.length < 5 || email.length > 254 || !EMAIL_RE.test(email)) {
    errors.email = "يرجى إدخال بريد إلكتروني صحيح.";
  }
  if (!VALID_TEAM_SIZES.has(teamSize)) {
    errors.team_size = "يرجى اختيار حجم الفريق.";
  }
  if (!VALID_PREFERRED_TIMES.has(preferredTime)) {
    errors.preferred_time = "يرجى اختيار وقت تواصل صحيح.";
  }

  if (Object.keys(errors).length > 0) {
    return jsonResponse(
      { error: "يرجى مراجعة الحقول المطلوبة وتصحيح البيانات.", fields: errors },
      400,
      origin,
    );
  }

  const normalizedEmail = normalizeEmailForRateLimit(email);
  const utmSource = normalizeOptionalString(payload.utm_source, 150);
  const utmMedium = normalizeOptionalString(payload.utm_medium, 150);
  const utmCampaign = normalizeOptionalString(payload.utm_campaign, 150);
  const utmTerm = normalizeOptionalString(payload.utm_term, 150);
  const utmContent = normalizeOptionalString(payload.utm_content, 150);
  const referrer = normalizeOptionalString(payload.referrer, 500);
  const landingUrl = normalizeOptionalString(payload.landing_url, 500);
  const userAgent = normalizeOptionalString(req.headers.get("user-agent"), 500);

  // Require only Supabase env vars up front; missing RESEND_API_KEY must NOT fail the request.
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("demo-lead misconfiguration: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return jsonResponse({ error: "الخدمة غير متاحة مؤقتاً. يرجى المحاولة لاحقاً." }, 500, origin);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Atomic rate-limit check + insert via Postgres RPC with transaction advisory lock.
  const { data: rpcRows, error: rpcError } = await supabase.rpc("submit_demo_lead", {
    p_name: name,
    p_company: company,
    p_phone: phone,
    p_email: email,
    p_normalized_email: normalizedEmail,
    p_team_size: teamSize,
    p_country: country,
    p_preferred_time: preferredTime,
    p_utm_source: utmSource,
    p_utm_medium: utmMedium,
    p_utm_campaign: utmCampaign,
    p_utm_term: utmTerm,
    p_utm_content: utmContent,
    p_referrer: referrer,
    p_landing_url: landingUrl,
    p_client_ip: clientIp,
    p_user_agent: userAgent,
    p_global_limit: GLOBAL_HOURLY_CAP,
    p_ip_limit: PER_IP_HOURLY_CAP,
    p_email_limit: PER_EMAIL_HOURLY_CAP,
    p_window_seconds: WINDOW_SECONDS,
  });

  if (rpcError || !Array.isArray(rpcRows) || rpcRows.length === 0) {
    console.error("submit_demo_lead RPC failed:", rpcError?.message ?? "empty result");
    return jsonResponse({ error: "تعذّر حفظ الطلب حالياً. يرجى المحاولة مرة أخرى." }, 500, origin);
  }

  const result = rpcRows[0] as {
    status: string;
    lead_id: string | null;
    should_alert: boolean;
  };

  if (result.status === "global_rate_limited") {
    console.error("[ALERT] demo_lead_global_hourly_cap_tripped", {
      limit: GLOBAL_HOURLY_CAP,
      shouldAlert: result.should_alert,
    });
    if (result.should_alert && resendApiKey) {
      try {
        await sendResendEmail(resendApiKey, {
          subject: "[Alert] Tashil /demo/ global hourly rate limit reached",
          html: `<p>The global hourly cap (${GLOBAL_HOURLY_CAP} leads/hour) for <code>demo-lead</code> was reached. Subsequent requests in this window are being rate-limited (429). Check <code>public.demo_leads</code> for potential spam activity.</p>`,
        });
      } catch (alertErr) {
        console.error("Failed to send global-cap alert email:", alertErr);
      }
    }
    return jsonResponse(
      { error: "تم استلام عدد كبير من الطلبات حالياً. يرجى المحاولة لاحقاً أو التواصل معنا عبر واتساب." },
      429,
      origin,
      { "Retry-After": "3600" },
    );
  }

  if (result.status === "ip_rate_limited" || result.status === "email_rate_limited") {
    return jsonResponse(
      { error: "تم استلام عدة طلبات مؤخراً من هذا الاتصال أو البريد الإلكتروني. يرجى المحاولة لاحقاً أو التواصل عبر واتساب." },
      429,
      origin,
      { "Retry-After": "3600" },
    );
  }

  const leadId = result.lead_id;
  if (!leadId) {
    return jsonResponse({ error: "تعذّر حفظ الطلب حالياً. يرجى المحاولة مرة أخرى." }, 500, origin);
  }

  // If RESEND_API_KEY is missing, keep the saved lead (email_sent=false), log an alert, and return success.
  if (!resendApiKey) {
    console.error("[ALERT] demo_lead_saved_without_email", {
      lead_id: leadId,
      reason: "RESEND_API_KEY is not configured",
    });
    return jsonResponse(
      {
        success: true,
        lead_id: leadId,
        email_queued: false,
      },
      200,
      origin,
    );
  }

  const safeName = escapeHtml(name);
  const safeCompany = escapeHtml(company);
  const safePhone = escapeHtml(phone);
  const safeEmail = escapeHtml(email);
  const safeTeamSize = escapeHtml(teamSize);
  const safeCountry = escapeHtml(COUNTRY_LABELS[country] ?? country);
  const safePreferredTime = escapeHtml(PREFERRED_TIME_LABELS[preferredTime] ?? preferredTime);
  const safeLeadId = escapeHtml(leadId);

  const trackingRows = [
    ["UTM Source", utmSource],
    ["UTM Medium", utmMedium],
    ["UTM Campaign", utmCampaign],
    ["UTM Term", utmTerm],
    ["UTM Content", utmContent],
    ["Referrer", referrer],
    ["Landing URL", landingUrl],
  ]
    .filter(([, val]) => Boolean(val))
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding: 6px 0; color: #65558F; font-size: 13px; width: 140px;">${escapeHtml(label as string)}</td>
          <td style="padding: 6px 0; color: #1D1B20; font-size: 13px; word-break: break-all;">${escapeHtml(val as string)}</td>
        </tr>`,
    )
    .join("");

  const htmlBody = `
    <div dir="rtl" style="font-family: 'Cairo', Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #FEF7FF; color: #1D1B20; padding: 28px; border-radius: 16px; border: 1px solid #EADDFF;">
      <div style="background: #6750A4; color: #FFFFFF; padding: 22px 24px; border-radius: 12px; margin-bottom: 22px;">
        <div style="font-size: 12px; opacity: 0.9; margin-bottom: 4px;">Tashil — Switch Point</div>
        <h1 style="margin: 0; font-size: 20px; font-weight: 700;">طلب ديمو جديد لتطبيق تسهيل</h1>
      </div>

      <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E6E0E9;">
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F; width: 38%;">الاسم الكامل</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px; font-weight: 600;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">الشركة</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px; font-weight: 600;">${safeCompany}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">الهاتف / واتساب</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;" dir="ltr">${safePhone}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">البريد الإلكتروني</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;" dir="ltr">
            <a href="mailto:${encodeURIComponent(email)}" style="color: #6750A4; text-decoration: none;">${safeEmail}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">حجم الفريق</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;">${safeTeamSize} موظف</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">الدولة</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;">${safeCountry}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-size: 13px; color: #65558F;">الوقت المفضل للتواصل</td>
          <td style="padding: 12px 16px; font-size: 15px;">${safePreferredTime}</td>
        </tr>
      </table>

      ${
        trackingRows
          ? `<div dir="ltr" style="margin-top: 20px; padding: 14px 16px; background: #F3EDF7; border-radius: 10px;">
               <div style="font-size: 12px; font-weight: 700; color: #21005D; margin-bottom: 8px;">Attribution &amp; Source</div>
               <table style="width: 100%; border-collapse: collapse;">${trackingRows}</table>
             </div>`
          : ""
      }

      <p style="font-size: 12px; color: #49454F; margin-top: 20px;">
        Lead ID: <code style="direction: ltr; display: inline-block;">${safeLeadId}</code> — Submitted via sw-point.com/demo/
      </p>
    </div>
  `;

  try {
    const emailRes = await sendResendEmail(resendApiKey, {
      replyTo: sanitizeHeaderValue(email),
      subject: `طلب ديمو لتسهيل — ${sanitizeHeaderValue(company)} (${sanitizeHeaderValue(name)})`,
      html: htmlBody,
    });

    if (!emailRes.ok) {
      console.error("[ALERT] demo_lead_saved_without_email", {
        lead_id: leadId,
        reason: `Resend API error (${emailRes.status})`,
      });
      // Attempt a minimal fallback alert so the team knows a lead is waiting in demo_leads.
      try {
        await sendResendEmail(resendApiKey, {
          subject: `[Alert] Tashil demo lead saved without notification (${safeLeadId})`,
          html: `<p>Lead <code>${safeLeadId}</code> was saved in <code>public.demo_leads</code>, but the formatted notification email failed with HTTP ${emailRes.status}.</p>`,
        });
      } catch (_) {
        // Already logged above
      }
      return jsonResponse(
        {
          success: true,
          lead_id: leadId,
          email_queued: false,
        },
        200,
        origin,
      );
    }

    await supabase
      .from("demo_leads")
      .update({ email_sent: true, resend_email_id: emailRes.id })
      .eq("id", leadId);

    return jsonResponse(
      {
        success: true,
        lead_id: leadId,
        email_queued: true,
      },
      200,
      origin,
    );
  } catch (err) {
    console.error("[ALERT] demo_lead_saved_without_email", {
      lead_id: leadId,
      reason: String(err),
    });
    return jsonResponse(
      {
        success: true,
        lead_id: leadId,
        email_queued: false,
      },
      200,
      origin,
    );
  }
});
