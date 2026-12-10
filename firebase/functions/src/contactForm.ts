import { Firestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import { onRequest } from "firebase-functions/v2/https";
import { defineBoolean, defineSecret, defineString } from "firebase-functions/params";
import { buildContactEmail } from "./contactMailer";
import { checkAndIncrementContactRateLimit } from "./contactRateLimit";
import { validateContactPayload } from "./contactValidation";
import { SUPPORT_RECIPIENT, sendMailViaGmailSmtp } from "./mailer";
import {
  GLOBAL_HOURLY_CAP,
  MAX_BODY_BYTES,
  buildCorsHeaders,
  extractClientIp,
  isAllowedOrigin,
} from "./validation";

interface ContactFormDeps {
  db: Firestore;
  gmailSmtpUser: ReturnType<typeof defineSecret>;
  gmailSmtpPass: ReturnType<typeof defineSecret>;
  allowLocalhostCors: ReturnType<typeof defineBoolean>;
  emailFrom: ReturnType<typeof defineString>;
}

function applyHeaders(
  res: { set: (name: string, value: string) => unknown },
  headers: Record<string, string>,
): void {
  for (const [key, value] of Object.entries(headers)) {
    res.set(key, value);
  }
}

export function createContactFormFunction(deps: ContactFormDeps) {
  return onRequest(
    {
      region: "europe-west1",
      minInstances: 0,
      maxInstances: 5,
      memory: "256MiB",
      timeoutSeconds: 30,
      secrets: [deps.gmailSmtpUser, deps.gmailSmtpPass],
    },
    async (req, res) => {
      const allowLocalhost = deps.allowLocalhostCors.value();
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

      const validation = validateContactPayload(payload);
      if (!validation.ok) {
        res.status(validation.status).json({ error: validation.error });
        return;
      }

      const contact = validation.data;
      const clientIp = extractClientIp(req.headers["x-forwarded-for"], req.ip);

      let limitResult;
      try {
        limitResult = await checkAndIncrementContactRateLimit(deps.db, {
          clientIp,
          normalizedEmail: contact.normalizedEmail,
        });
      } catch (err) {
        logger.error("contactForm Firestore rate-limit transaction failed", {
          reason: err instanceof Error ? err.message : "unknown_error",
        });
        res.status(500).json({ error: "Failed to send message. Please try again." });
        return;
      }

      const smtpUser = deps.gmailSmtpUser.value()?.trim() || "";
      const smtpPass = deps.gmailSmtpPass.value()?.trim() || "";
      const hasSmtpCredentials = Boolean(smtpUser && smtpPass);
      const fromAddress = deps.emailFrom.value().trim() || "Switch Point <support@sw-point.com>";

      if (limitResult.status === "global_rate_limited") {
        logger.error("[ALERT] contact_form_global_hourly_cap_tripped", {
          limit: GLOBAL_HOURLY_CAP,
          shouldAlert: limitResult.shouldAlert,
        });
        if (limitResult.shouldAlert && hasSmtpCredentials) {
          try {
            await sendMailViaGmailSmtp(
              { user: smtpUser, pass: smtpPass },
              {
                from: fromAddress,
                to: [SUPPORT_RECIPIENT],
                subject: "[Alert] sw-point.com contact form global hourly rate limit reached",
                html: `<p>The global hourly cap (${GLOBAL_HOURLY_CAP} submissions/hour) for <code>contactForm</code> was reached. Subsequent requests in this window are being rate-limited (429).</p>`,
              },
            );
          } catch {
            logger.error("Failed to send contactForm global-cap alert email");
          }
        }
        res.set("Retry-After", "3600");
        res.status(429).json({
          error:
            "We are receiving a high volume of messages right now. Please try again later or email support@sw-point.com directly.",
        });
        return;
      }

      if (limitResult.status === "ip_rate_limited" || limitResult.status === "email_rate_limited") {
        res.set("Retry-After", "3600");
        res.status(429).json({
          error:
            "Multiple messages were received recently from this connection or email. Please try again later or email support@sw-point.com directly.",
        });
        return;
      }

      if (!hasSmtpCredentials) {
        logger.error("contactForm misconfiguration: Gmail SMTP credentials are not configured");
        res.status(500).json({ error: "Email service not configured." });
        return;
      }

      try {
        const mail = buildContactEmail(contact, fromAddress);
        const emailRes = await sendMailViaGmailSmtp({ user: smtpUser, pass: smtpPass }, mail);
        res.status(200).json({
          success: true,
          ...(emailRes.messageId ? { id: emailRes.messageId } : {}),
        });
      } catch {
        logger.error("contactForm failed to send email via Gmail SMTP");
        res.status(500).json({ error: "Failed to send message. Please try again." });
      }
    },
  );
}
