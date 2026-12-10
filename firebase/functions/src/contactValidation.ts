import {
  EMAIL_RE,
  normalizeEmailForRateLimit,
  normalizeOptionalString,
} from "./validation";

export const MAX_CONTACT_NAME_LEN = 120;
export const MAX_CONTACT_EMAIL_LEN = 254;
export const MAX_CONTACT_PHONE_LEN = 40;
export const MAX_CONTACT_COMPANY_LEN = 120;
export const MAX_CONTACT_PROJECT_TYPE_LEN = 100;
export const MAX_CONTACT_MESSAGE_LEN = 5_000;

export interface ValidatedContactPayload {
  name: string;
  email: string;
  normalizedEmail: string;
  phone: string | null;
  company: string | null;
  projectType: string | null;
  message: string;
}

export type ContactValidationResult =
  | { ok: true; data: ValidatedContactPayload }
  | { ok: false; status: number; error: string };

export function validateContactPayload(
  payload: Record<string, unknown>,
): ContactValidationResult {
  const honeypot = typeof payload.website === "string" ? payload.website.trim() : "";
  if (honeypot.length > 0) {
    return {
      ok: false,
      status: 400,
      error: "Could not submit your message.",
    };
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const message = typeof payload.message === "string" ? payload.message.trim() : "";

  if (!name || !email || !message) {
    return {
      ok: false,
      status: 400,
      error: "Missing required fields: name, email, message",
    };
  }

  if (name.length > MAX_CONTACT_NAME_LEN) {
    return {
      ok: false,
      status: 400,
      error: `Name must be at most ${MAX_CONTACT_NAME_LEN} characters.`,
    };
  }

  if (email.length < 5 || email.length > MAX_CONTACT_EMAIL_LEN || !EMAIL_RE.test(email)) {
    return {
      ok: false,
      status: 400,
      error: "Please enter a valid email address.",
    };
  }

  if (message.length > MAX_CONTACT_MESSAGE_LEN) {
    return {
      ok: false,
      status: 400,
      error: `Message must be at most ${MAX_CONTACT_MESSAGE_LEN} characters.`,
    };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      normalizedEmail: normalizeEmailForRateLimit(email),
      phone: normalizeOptionalString(payload.phone, MAX_CONTACT_PHONE_LEN),
      company: normalizeOptionalString(payload.company, MAX_CONTACT_COMPANY_LEN),
      projectType: normalizeOptionalString(payload.projectType, MAX_CONTACT_PROJECT_TYPE_LEN),
      message,
    },
  };
}
