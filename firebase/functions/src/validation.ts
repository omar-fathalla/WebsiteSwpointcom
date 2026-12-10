import { createHash } from "node:crypto";

export const PROD_ALLOWED_ORIGINS = new Set<string>([
  "https://sw-point.com",
  "https://www.sw-point.com",
]);

export const LOCALHOST_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export const VALID_TEAM_SIZES = new Set<string>(["1-15", "16-50", "51-150", "151-500", "500+"]);
export const VALID_COUNTRIES = new Set<string>(["EG", "AE"]);
export const VALID_PREFERRED_TIMES = new Set<string>(["morning", "afternoon", "evening", "anytime"]);

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EGYPT_PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
export const UAE_PHONE_RE = /^(?:\+?971|0)?5[024568]\d{7}$/;

export const MAX_BODY_BYTES = 16_384;
export const GLOBAL_HOURLY_CAP = 100;
export const PER_IP_HOURLY_CAP = 5;
export const PER_EMAIL_HOURLY_CAP = 3;
export const HOUR_MS = 3_600_000;
/** Keep limiter docs for 2 hours past bucket start so Firestore TTL cleans them safely after the window. */
export const LIMITER_TTL_MS = 2 * HOUR_MS;

export interface ValidatedDemoLead {
  name: string;
  company: string;
  country: "EG" | "AE";
  phone: string;
  email: string;
  normalizedEmail: string;
  team_size: string;
  preferred_time: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  referrer: string | null;
  landing_url: string | null;
}

export type ValidationResult =
  | { ok: true; data: ValidatedDemoLead }
  | { ok: false; status: number; error: string; fields?: Record<string, string> };

export function isAllowedOrigin(origin: string | undefined | null, allowLocalhost: boolean): boolean {
  if (!origin) return false;
  if (PROD_ALLOWED_ORIGINS.has(origin)) return true;
  if (allowLocalhost && LOCALHOST_ORIGIN_RE.test(origin)) return true;
  return false;
}

export function buildCorsHeaders(
  origin: string | undefined | null,
  allowLocalhost: boolean,
): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "600",
  };
  if (origin && isAllowedOrigin(origin, allowLocalhost)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function normalizeOptionalString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

/**
 * Lowercase and strip plus-addressing from the local part (e.g. user+tag@domain -> user@domain)
 * so rate limiting cannot be bypassed via email aliases.
 */
export function normalizeEmailForRateLimit(email: string): string {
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
export function isValidPhoneForCountry(phone: string, country: string): boolean {
  const compact = phone.replace(/[\s\-()]/g, "");
  if (country === "EG") return EGYPT_PHONE_RE.test(compact);
  if (country === "AE") return UAE_PHONE_RE.test(compact);
  return EGYPT_PHONE_RE.test(compact) || UAE_PHONE_RE.test(compact);
}

/**
 * Read client IP from Cloud Run's x-forwarded-for first hop, falling back to req.ip.
 */
export function extractClientIp(
  forwardedForHeader: string | string[] | undefined,
  reqIp: string | undefined,
): string | null {
  const rawForwarded = Array.isArray(forwardedForHeader)
    ? forwardedForHeader[0]
    : forwardedForHeader;
  if (typeof rawForwarded === "string" && rawForwarded.trim()) {
    const firstHop = rawForwarded.split(",")[0]?.trim();
    if (firstHop) return firstHop.slice(0, 100);
  }
  if (typeof reqIp === "string" && reqIp.trim()) {
    return reqIp.trim().slice(0, 100);
  }
  return null;
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export interface RateLimitKeys {
  bucket: number;
  expiresAt: Date;
  globalDocId: string;
  ipDocId: string | null;
  emailDocId: string;
}

/**
 * Compute hour-bucket Firestore document IDs for rate limiting.
 * IP and normalized email are SHA-256 hashed so no raw PII appears in limiter doc IDs.
 */
export function buildRateLimitKeys(
  clientIp: string | null,
  normalizedEmail: string,
  nowMs: number = Date.now(),
): RateLimitKeys {
  const bucket = Math.floor(nowMs / HOUR_MS);
  const bucketStartMs = bucket * HOUR_MS;
  const expiresAt = new Date(bucketStartMs + LIMITER_TTL_MS);

  return {
    bucket,
    expiresAt,
    globalDocId: `global_${bucket}`,
    ipDocId: clientIp ? `ip_${sha256Hex(clientIp)}_${bucket}` : null,
    emailDocId: `email_${sha256Hex(normalizedEmail)}_${bucket}`,
  };
}

export function validateDemoLeadPayload(payload: Record<string, unknown>): ValidationResult {
  const honeypot = typeof payload.website === "string" ? payload.website.trim() : "";
  if (honeypot.length > 0) {
    return {
      ok: false,
      status: 400,
      error: "Could not submit your request.",
    };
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

  const fields: Record<string, string> = {};

  if (name.length < 2 || name.length > 120) {
    fields.name = "Please enter your full name (2 to 120 characters).";
  }
  if (company.length < 2 || company.length > 120) {
    fields.company = "Please enter your company name (2 to 120 characters).";
  }
  if (!VALID_COUNTRIES.has(country)) {
    fields.country = "Please select a country (Egypt or UAE).";
  }
  if (!phone || phone.length > 30 || !isValidPhoneForCountry(phone, country)) {
    if (country === "EG") {
      fields.phone =
        "Please enter a valid Egyptian mobile number (e.g., 01000000000 or +201000000000).";
    } else if (country === "AE") {
      fields.phone =
        "Please enter a valid UAE mobile number (e.g., 0500000000 or +971500000000).";
    } else {
      fields.phone = "Please enter a valid Egypt or UAE phone number.";
    }
  }
  if (email.length < 5 || email.length > 254 || !EMAIL_RE.test(email)) {
    fields.email = "Please enter a valid work email address.";
  }
  if (!VALID_TEAM_SIZES.has(teamSize)) {
    fields.team_size = "Please select your team size.";
  }
  if (!VALID_PREFERRED_TIMES.has(preferredTime)) {
    fields.preferred_time = "Please select a valid preferred time.";
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      status: 400,
      error: "Please review the required fields and fix the highlighted errors.",
      fields,
    };
  }

  return {
    ok: true,
    data: {
      name,
      company,
      country: country as "EG" | "AE",
      phone,
      email,
      normalizedEmail: normalizeEmailForRateLimit(email),
      team_size: teamSize,
      preferred_time: preferredTime,
      utm_source: normalizeOptionalString(payload.utm_source, 150),
      utm_medium: normalizeOptionalString(payload.utm_medium, 150),
      utm_campaign: normalizeOptionalString(payload.utm_campaign, 150),
      utm_term: normalizeOptionalString(payload.utm_term, 150),
      utm_content: normalizeOptionalString(payload.utm_content, 150),
      referrer: normalizeOptionalString(payload.referrer, 500),
      landing_url: normalizeOptionalString(payload.landing_url, 500),
    },
  };
}
