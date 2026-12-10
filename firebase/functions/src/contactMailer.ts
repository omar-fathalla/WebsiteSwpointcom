import { ValidatedContactPayload } from "./contactValidation";
import { MailMessage, SUPPORT_RECIPIENT } from "./mailer";
import { escapeHtml, sanitizeHeaderValue } from "./validation";

export function buildContactEmail(
  contact: ValidatedContactPayload,
  fromAddress: string,
): MailMessage {
  const safeName = escapeHtml(contact.name);
  const safeEmail = escapeHtml(contact.email);
  const safeMessage = escapeHtml(contact.message);
  const safeMailto = encodeURIComponent(contact.email);
  const headerName = sanitizeHeaderValue(contact.name);
  const headerEmail = sanitizeHeaderValue(contact.email);

  const optionalRows = [
    ["Phone / WhatsApp", contact.phone],
    ["Company / Fleet Size", contact.company],
    ["Project Type", contact.projectType],
  ]
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(
      ([label, value]) => `
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(189,195,206,0.1);">
              <span style="font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #5BA8FF;">${escapeHtml(label)}</span><br/>
              <span style="font-size: 16px; color: #e6edf3;">${escapeHtml(value)}</span>
            </td>
          </tr>`,
    )
    .join("");

  const html = `
      <div style="font-family: 'Roboto', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0d1117; color: #e6edf3; padding: 32px; border-radius: 16px;">
        <div style="background: linear-gradient(135deg, #5BA8FF 0%, #26C6B0 100%); padding: 24px; border-radius: 12px; margin-bottom: 24px;">
          <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #fff; letter-spacing: -0.03em;">New Project Enquiry — Switch Point</h1>
        </div>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(189,195,206,0.1);">
              <span style="font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #5BA8FF;">From</span><br/>
              <span style="font-size: 16px; color: #e6edf3;">${safeName}</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid rgba(189,195,206,0.1);">
              <span style="font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #5BA8FF;">Reply To</span><br/>
              <a href="mailto:${safeMailto}" style="font-size: 16px; color: #26C6B0; text-decoration: none;">${safeEmail}</a>
            </td>
          </tr>${optionalRows}
          <tr>
            <td style="padding: 16px 0;">
              <span style="font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #5BA8FF;">Message</span><br/>
              <p style="font-size: 15px; line-height: 1.8; color: #b0bac6; margin: 8px 0 0; white-space: pre-wrap;">${safeMessage}</p>
            </td>
          </tr>
        </table>
        <p style="font-size: 12px; color: #5a6270; margin-top: 24px; padding-top: 16px; border-top: 1px solid rgba(189,195,206,0.1);">
          Sent via the Switch Point portfolio contact form at sw-point.com
        </p>
      </div>
    `;

  return {
    from: fromAddress,
    to: [SUPPORT_RECIPIENT],
    replyTo: headerEmail,
    subject: `New Project Enquiry from ${headerName} — Switch Point`,
    html,
  };
}
