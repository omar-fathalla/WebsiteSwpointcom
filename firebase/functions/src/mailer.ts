import nodemailer from "nodemailer";
import { ValidatedDemoLead, escapeHtml, sanitizeHeaderValue } from "./validation";

export const SUPPORT_RECIPIENT = "support@sw-point.com";

const COUNTRY_LABELS: Record<string, string> = {
  EG: "Egypt",
  AE: "United Arab Emirates",
};

const PREFERRED_TIME_LABELS: Record<string, string> = {
  morning: "Morning (9:00 AM – 12:00 PM)",
  afternoon: "Afternoon (12:00 PM – 3:00 PM)",
  evening: "Evening (3:00 PM – 6:00 PM)",
  anytime: "Any time",
};

export interface GmailSmtpCredentials {
  user: string;
  pass: string;
}

export interface MailMessage {
  from: string;
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
}

export interface MailSendResult {
  ok: boolean;
  messageId: string | null;
}

/**
 * Email delivery provider backed by Gmail SMTP (smtp.gmail.com:465, TLS) via nodemailer.
 * Isolated in this module so the transport can be swapped without touching
 * the HTTP handler or Firestore transaction logic.
 */
export async function sendMailViaGmailSmtp(
  credentials: GmailSmtpCredentials,
  message: MailMessage,
): Promise<MailSendResult> {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: credentials.user,
      pass: credentials.pass,
    },
  });

  const info = await transporter.sendMail({
    from: message.from,
    to: message.to.join(", "),
    ...(message.replyTo ? { replyTo: message.replyTo } : {}),
    subject: message.subject,
    html: message.html,
  });

  return {
    ok: true,
    messageId: typeof info.messageId === "string" ? info.messageId : null,
  };
}

export function buildDemoLeadEmail(
  leadId: string,
  lead: ValidatedDemoLead,
  fromAddress: string,
): MailMessage {
  const safeName = escapeHtml(lead.name);
  const safeCompany = escapeHtml(lead.company);
  const safePhone = escapeHtml(lead.phone);
  const safeEmail = escapeHtml(lead.email);
  const safeTeamSize = escapeHtml(lead.team_size);
  const safeCountry = escapeHtml(COUNTRY_LABELS[lead.country] ?? lead.country);
  const safePreferredTime = escapeHtml(
    PREFERRED_TIME_LABELS[lead.preferred_time] ?? lead.preferred_time,
  );
  const safeLeadId = escapeHtml(leadId);

  const trackingRows = [
    ["UTM Source", lead.utm_source],
    ["UTM Medium", lead.utm_medium],
    ["UTM Campaign", lead.utm_campaign],
    ["UTM Term", lead.utm_term],
    ["UTM Content", lead.utm_content],
    ["Referrer", lead.referrer],
    ["Landing URL", lead.landing_url],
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

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #FEF7FF; color: #1D1B20; padding: 28px; border-radius: 16px; border: 1px solid #EADDFF;">
      <div style="background: #6750A4; color: #FFFFFF; padding: 22px 24px; border-radius: 12px; margin-bottom: 22px;">
        <div style="font-size: 12px; opacity: 0.9; margin-bottom: 4px;">Tashil — Switch Point</div>
        <h1 style="margin: 0; font-size: 20px; font-weight: 700;">New Tashil Demo Request</h1>
      </div>

      <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E6E0E9;">
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F; width: 38%;">Full name</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px; font-weight: 600;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">Company</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px; font-weight: 600;">${safeCompany}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">Phone / WhatsApp</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;">${safePhone}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">Work email</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;">
            <a href="mailto:${encodeURIComponent(lead.email)}" style="color: #6750A4; text-decoration: none;">${safeEmail}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">Team size</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;">${safeTeamSize} employees</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 13px; color: #65558F;">Country</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #F3EDF7; font-size: 15px;">${safeCountry}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-size: 13px; color: #65558F;">Preferred contact time</td>
          <td style="padding: 12px 16px; font-size: 15px;">${safePreferredTime}</td>
        </tr>
      </table>

      ${
        trackingRows
          ? `<div style="margin-top: 20px; padding: 14px 16px; background: #F3EDF7; border-radius: 10px;">
               <div style="font-size: 12px; font-weight: 700; color: #21005D; margin-bottom: 8px;">Attribution &amp; Source</div>
               <table style="width: 100%; border-collapse: collapse;">${trackingRows}</table>
             </div>`
          : ""
      }

      <p style="font-size: 12px; color: #49454F; margin-top: 20px;">
        Lead ID: <code>${safeLeadId}</code> — Submitted via sw-point.com/demo/
      </p>
    </div>
  `;

  return {
    from: fromAddress,
    to: [SUPPORT_RECIPIENT],
    replyTo: sanitizeHeaderValue(lead.email),
    subject: `Tashil Demo Request — ${sanitizeHeaderValue(lead.company)} (${sanitizeHeaderValue(lead.name)})`,
    html,
  };
}
