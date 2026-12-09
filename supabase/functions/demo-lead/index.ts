import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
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
  anytime: "في أي وقت خلال ساعات العمل",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_RE = /^[+\d\s()\-]{7,30}$/;

const MAX_BODY_BYTES = 16_384;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_PER_IP_PER_HOUR = 5;
const MAX_PER_EMAIL_PER_HOUR = 3;

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.has(origin) || LOCALHOST_ORIGIN_RE.test(origin);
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

function extractClientIp(req: Request): string | null {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 100);

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 100);

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 100);
  }
  return null;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");

  if (req.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) {
      return new Response(null, { status: 403, headers: { "Vary": "Origin" } });
    }
    return new Response(null, { status: 204, headers: buildCorsHeaders(origin) });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, origin);
  }

  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse({ error: "Origin not allowed." }, 403, origin);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "Request payload too large." }, 413, origin);
  }

  let payload: Record<string, unknown>;
  try {
    const rawText = await req.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: "Request payload too large." }, 413, origin);
    }
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "Invalid JSON payload." }, 400, origin);
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400, origin);
  }

  // Honeypot rejection: bots that fill the hidden website field are rejected.
  const honeypot = typeof payload.website === "string" ? payload.website.trim() : "";
  if (honeypot.length > 0) {
    return jsonResponse({ error: "Invalid submission." }, 400, origin);
  }

  // TODO: Add Cloudflare Turnstile verification here before accepting the lead
  // (verify payload.cf_turnstile_response against https://challenges.cloudflare.com/turnstile/v0/siteverify
  // using TURNSTILE_SECRET_KEY from Deno.env).

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const company = typeof payload.company === "string" ? payload.company.trim() : "";
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const teamSize = typeof payload.team_size === "string" ? payload.team_size.trim() : "";
  const country = typeof payload.country === "string" ? payload.country.trim().toUpperCase() : "";
  const preferredTime = typeof payload.preferred_time === "string" ? payload.preferred_time.trim() : "";

  const errors: Record<string, string> = {};

  if (name.length < 2 || name.length > 120) {
    errors.name = "Please enter a valid full name (2–120 characters).";
  }
  if (company.length < 2 || company.length > 120) {
    errors.company = "Please enter a valid company name (2–120 characters).";
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (!PHONE_CHARS_RE.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.phone = "Please enter a valid phone or WhatsApp number.";
  }
  if (email.length < 5 || email.length > 254 || !EMAIL_RE.test(email)) {
    errors.email = "Please enter a valid work email address.";
  }
  if (!VALID_TEAM_SIZES.has(teamSize)) {
    errors.team_size = "Please select a valid team size range.";
  }
  if (!VALID_COUNTRIES.has(country)) {
    errors.country = "Please select Egypt or UAE.";
  }
  if (!VALID_PREFERRED_TIMES.has(preferredTime)) {
    errors.preferred_time = "Please select a valid preferred contact time.";
  }

  if (Object.keys(errors).length > 0) {
    return jsonResponse(
      { error: "Validation failed.", fields: errors },
      400,
      origin,
    );
  }

  const utmSource = normalizeOptionalString(payload.utm_source, 150);
  const utmMedium = normalizeOptionalString(payload.utm_medium, 150);
  const utmCampaign = normalizeOptionalString(payload.utm_campaign, 150);
  const utmTerm = normalizeOptionalString(payload.utm_term, 150);
  const utmContent = normalizeOptionalString(payload.utm_content, 150);
  const referrer = normalizeOptionalString(payload.referrer, 500);
  const landingUrl = normalizeOptionalString(payload.landing_url, 500);
  const clientIp = extractClientIp(req);
  const userAgent = normalizeOptionalString(req.headers.get("user-agent"), 500);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    console.error("demo-lead misconfiguration: missing required environment variables");
    return jsonResponse({ error: "Service temporarily unavailable." }, 500, origin);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Time-window rate limiting by IP and email using the demo_leads table.
  const windowStartIso = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();

  if (clientIp) {
    const { count: ipCount, error: ipCountError } = await supabase
      .from("demo_leads")
      .select("id", { count: "exact", head: true })
      .eq("client_ip", clientIp)
      .gte("created_at", windowStartIso);

    if (ipCountError) {
      console.error("Rate limit IP query error:", ipCountError.message);
      return jsonResponse({ error: "Could not process request. Please try again." }, 500, origin);
    }

    if ((ipCount ?? 0) >= MAX_PER_IP_PER_HOUR) {
      return jsonResponse(
        { error: "Too many demo requests from this connection. Please try again later." },
        429,
        origin,
        { "Retry-After": "3600" },
      );
    }
  }

  const { count: emailCount, error: emailCountError } = await supabase
    .from("demo_leads")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", windowStartIso);

  if (emailCountError) {
    console.error("Rate limit email query error:", emailCountError.message);
    return jsonResponse({ error: "Could not process request. Please try again." }, 500, origin);
  }

  if ((emailCount ?? 0) >= MAX_PER_EMAIL_PER_HOUR) {
    return jsonResponse(
      { error: "A demo request for this email was already received recently. We will contact you shortly." },
      429,
      origin,
      { "Retry-After": "3600" },
    );
  }

  const { data: insertedLead, error: insertError } = await supabase
    .from("demo_leads")
    .insert({
      name,
      company,
      phone,
      email,
      team_size: teamSize,
      country,
      preferred_time: preferredTime,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      utm_term: utmTerm,
      utm_content: utmContent,
      referrer,
      landing_url: landingUrl,
      client_ip: clientIp,
      user_agent: userAgent,
    })
    .select("id, created_at")
    .single();

  if (insertError || !insertedLead) {
    console.error("Failed to insert demo lead:", insertError?.message ?? "unknown error");
    return jsonResponse({ error: "Could not save your request. Please try again." }, 500, origin);
  }

  const safeName = escapeHtml(name);
  const safeCompany = escapeHtml(company);
  const safePhone = escapeHtml(phone);
  const safeEmail = escapeHtml(email);
  const safeTeamSize = escapeHtml(teamSize);
  const safeCountry = escapeHtml(COUNTRY_LABELS[country] ?? country);
  const safePreferredTime = escapeHtml(PREFERRED_TIME_LABELS[preferredTime] ?? preferredTime);
  const safeLeadId = escapeHtml(insertedLead.id);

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
        <h1 style="margin: 0; font-size: 20px; font-weight: 700;">طلب عرض تجريبي جديد لتطبيق تسهيل</h1>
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
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Switch Point <noreply@email.sw-point.com>",
        to: ["support@sw-point.com"],
        reply_to: sanitizeHeaderValue(email),
        subject: `طلب عرض تجريبي لتسهيل — ${sanitizeHeaderValue(company)} (${sanitizeHeaderValue(name)})`,
        html: htmlBody,
      }),
    });

    const resendData = await resendRes.json().catch(() => ({}));

    if (!resendRes.ok) {
      console.error(`Resend API error (${resendRes.status}) for lead ${insertedLead.id}`);
      return jsonResponse(
        {
          success: true,
          lead_id: insertedLead.id,
          email_queued: false,
        },
        200,
        origin,
      );
    }

    const emailId = typeof resendData?.id === "string" ? resendData.id : null;
    await supabase
      .from("demo_leads")
      .update({ email_sent: true, resend_email_id: emailId })
      .eq("id", insertedLead.id);

    return jsonResponse(
      {
        success: true,
        lead_id: insertedLead.id,
        email_queued: true,
      },
      200,
      origin,
    );
  } catch (err) {
    console.error("Unexpected error sending demo-lead email:", err);
    return jsonResponse(
      {
        success: true,
        lead_id: insertedLead.id,
        email_queued: false,
      },
      200,
      origin,
    );
  }
});
