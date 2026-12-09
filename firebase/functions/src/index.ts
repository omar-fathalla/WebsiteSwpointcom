import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import { onRequest } from "firebase-functions/v2/https";
import { defineBoolean, defineSecret, defineString } from "firebase-functions/params";
import {
  SUPPORT_RECIPIENT,
  buildDemoLeadEmail,
  sendMailViaResend,
} from "./mailer";
import { LEADS_COLLECTION, submitDemoLeadWithRateLimit } from "./rateLimit";
import {
  GLOBAL_HOURLY_CAP,
  MAX_BODY_BYTES,
  buildCorsHeaders,
  escapeHtml,
  extractClientIp,
  isAllowedOrigin,
  normalizeOptionalString,
  validateDemoLeadPayload,
} from "./validation";

initializeApp();
const db = getFirestore();

const RESEND_API_KEY = defineSecret("RESEND_API_KEY");
const ALLOW_LOCALHOST_CORS = defineBoolean("ALLOW_LOCALHOST_CORS", { default: false });
const EMAIL_FROM = defineString("EMAIL_FROM", {
  default: "Switch Point <support@sw-point.com>",
});
const TURNSTILE_ENABLED = defineBoolean("TURNSTILE_ENABLED", { default: false });

function applyHeaders(
  res: { set: (name: string, value: string) => unknown },
  headers: Record<string, string>,
): void {
  for (const [key, value] of Object.entries(headers)) {
    res.set(key, value);
  }
}

export const demoLead = onRequest(
  {
    region: "europe-west1",
    minInstances: 0,
    maxInstances: 5,
    memory: "256MiB",
    timeoutSeconds: 30,
    secrets: [RESEND_API_KEY],
  },
  async (req, res) => {
    const allowLocalhost = ALLOW_LOCALHOST_CORS.value();
    const origin = req.headers.origin;

    // Reject missing or disallowed Origin headers on both OPTIONS and POST.
    if (!origin || !isAllowedOrigin(origin, allowLocalhost)) {
      res.set("Vary", "Origin");
      res.status(403).json({ error: "Origin not allowed." });
      return;
    }

    const corsHeaders = buildCorsHeaders(origin, allowLocalhost);
    applyHeaders(res, corsHeaders);

    if (req.method === "OPTIONS") {
      res.status(204).send("");
      return;
    }

    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed." });
      return;
    }

    const contentLength = Number(req.headers["content-length"] ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      res.status(413).json({ error: "Request payload is too large." });
      return;
    }

    if (req.rawBody && req.rawBody.byteLength > MAX_BODY_BYTES) {
      res.status(413).json({ error: "Request payload is too large." });
      return;
    }

    let payload: Record<string, unknown>;
    try {
      let parsed: unknown = req.body;
      if (typeof parsed === "string") {
        if (Buffer.byteLength(parsed, "utf8") > MAX_BODY_BYTES) {
          res.status(413).json({ error: "Request payload is too large." });
          return;
        }
        parsed = JSON.parse(parsed);
      } else if ((!parsed || typeof parsed !== "object") && req.rawBody) {
        parsed = JSON.parse(req.rawBody.toString("utf8"));
      }

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        res.status(400).json({ error: "Invalid request data." });
        return;
      }
      payload = parsed as Record<string, unknown>;
    } catch {
      res.status(400).json({ error: "Invalid request data." });
      return;
    }

    // TODO(turnstile): When enabling Cloudflare Turnstile, add
    // `const TURNSTILE_SECRET_KEY = defineSecret("TURNSTILE_SECRET_KEY")` to `secrets: [...]`
    // and verify `payload.cf_turnstile_response` against
    // `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
    if (TURNSTILE_ENABLED.value()) {
      logger.error("demoLead misconfiguration: TURNSTILE_ENABLED is true but verification is not wired");
      res.status(500).json({ error: "Service is temporarily unavailable. Please try again later." });
      return;
    }

    const validation = validateDemoLeadPayload(payload);
    if (!validation.ok) {
      res.status(validation.status).json({
        error: validation.error,
        ...(validation.fields ? { fields: validation.fields } : {}),
      });
      return;
    }

    const lead = validation.data;
    const clientIp = extractClientIp(req.headers["x-forwarded-for"], req.ip);
    const userAgent = normalizeOptionalString(req.headers["user-agent"], 500);

    let txResult;
    try {
      txResult = await submitDemoLeadWithRateLimit(db, lead, {
        clientIp,
        userAgent,
        source: "sw-point.com/demo/",
      });
    } catch (err) {
      logger.error("demoLead Firestore transaction failed", {
        reason: err instanceof Error ? err.message : "unknown_error",
      });
      res.status(500).json({ error: "Could not save your request right now. Please try again." });
      return;
    }

    const resendApiKey = RESEND_API_KEY.value()?.trim() || "";
    const fromAddress = EMAIL_FROM.value().trim() || "Switch Point <support@sw-point.com>";

    if (txResult.status === "global_rate_limited") {
      logger.error("[ALERT] demo_lead_global_hourly_cap_tripped", {
        limit: GLOBAL_HOURLY_CAP,
        shouldAlert: txResult.shouldAlert,
      });
      if (txResult.shouldAlert && resendApiKey) {
        try {
          await sendMailViaResend(resendApiKey, {
            from: fromAddress,
            to: [SUPPORT_RECIPIENT],
            subject: "[Alert] Tashil /demo/ global hourly rate limit reached",
            html: `<p>The global hourly cap (${GLOBAL_HOURLY_CAP} leads/hour) for <code>demoLead</code> was reached. Subsequent requests in this window are being rate-limited (429). Check the Firestore <code>${LEADS_COLLECTION}</code> collection for potential spam activity.</p>`,
          });
        } catch (alertErr) {
          logger.error("Failed to send global-cap alert email", {
            reason: alertErr instanceof Error ? alertErr.message : "unknown_error",
          });
        }
      }
      res.set("Retry-After", "3600");
      res.status(429).json({
        error:
          "We are receiving a high volume of requests right now. Please try again later or reach out on WhatsApp.",
      });
      return;
    }

    if (txResult.status === "ip_rate_limited" || txResult.status === "email_rate_limited") {
      res.set("Retry-After", "3600");
      res.status(429).json({
        error:
          "Multiple requests were received recently from this connection or email. Please try again later or contact us on WhatsApp.",
      });
      return;
    }

    const leadId = txResult.leadId;

    if (!resendApiKey) {
      logger.error("[ALERT] demo_lead_saved_without_email", {
        lead_id: leadId,
        reason: "RESEND_API_KEY is not configured",
      });
      res.status(200).json({
        success: true,
        lead_id: leadId,
        email_queued: false,
      });
      return;
    }

    try {
      const mail = buildDemoLeadEmail(leadId, lead, fromAddress);
      const emailRes = await sendMailViaResend(resendApiKey, mail);

      if (!emailRes.ok) {
        logger.error("[ALERT] demo_lead_saved_without_email", {
          lead_id: leadId,
          reason: `Resend API error (${emailRes.status})`,
        });
        try {
          await sendMailViaResend(resendApiKey, {
            from: fromAddress,
            to: [SUPPORT_RECIPIENT],
            subject: `[Alert] Tashil demo lead saved without notification (${escapeHtml(leadId)})`,
            html: `<p>Lead <code>${escapeHtml(leadId)}</code> was saved in Firestore <code>${LEADS_COLLECTION}</code>, but the formatted notification email failed with HTTP ${emailRes.status}.</p>`,
          });
        } catch {
          // Already logged above
        }
        res.status(200).json({
          success: true,
          lead_id: leadId,
          email_queued: false,
        });
        return;
      }

      await db.collection(LEADS_COLLECTION).doc(leadId).update({
        email_sent: true,
        ...(emailRes.id ? { resend_email_id: emailRes.id } : {}),
      });

      res.status(200).json({
        success: true,
        lead_id: leadId,
        email_queued: true,
      });
    } catch (err) {
      logger.error("[ALERT] demo_lead_saved_without_email", {
        lead_id: leadId,
        reason: err instanceof Error ? err.message : "unknown_error",
      });
      res.status(200).json({
        success: true,
        lead_id: leadId,
        email_queued: false,
      });
    }
  },
);
