import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  HOUR_MS,
  LIMITER_TTL_MS,
  buildRateLimitKeys,
  extractClientIp,
  isAllowedOrigin,
  isValidPhoneForCountry,
  normalizeEmailForRateLimit,
  validateDemoLeadPayload,
} from "../validation";

describe("isAllowedOrigin", () => {
  it("allows production origins and rejects missing/other origins", () => {
    assert.equal(isAllowedOrigin("https://sw-point.com", false), true);
    assert.equal(isAllowedOrigin("https://www.sw-point.com", false), true);
    assert.equal(isAllowedOrigin(undefined, false), false);
    assert.equal(isAllowedOrigin("https://evil.example.com", false), false);
    assert.equal(isAllowedOrigin("http://localhost:5173", false), false);
    assert.equal(isAllowedOrigin("http://localhost:5173", true), true);
    assert.equal(isAllowedOrigin("http://127.0.0.1:4173", true), true);
  });
});

describe("normalizeEmailForRateLimit", () => {
  it("lowercases and strips plus-addressing aliases", () => {
    assert.equal(normalizeEmailForRateLimit("User+promo@Company.COM"), "user@company.com");
    assert.equal(normalizeEmailForRateLimit("  plain@company.com "), "plain@company.com");
  });
});

describe("isValidPhoneForCountry", () => {
  it("validates Egypt and UAE mobile numbers", () => {
    assert.equal(isValidPhoneForCountry("01000000000", "EG"), true);
    assert.equal(isValidPhoneForCountry("+20 121 185 7725", "EG"), true);
    assert.equal(isValidPhoneForCountry("0500000000", "EG"), false);

    assert.equal(isValidPhoneForCountry("0500000000", "AE"), true);
    assert.equal(isValidPhoneForCountry("+971 55 871 5615", "AE"), true);
    assert.equal(isValidPhoneForCountry("01000000000", "AE"), false);
  });
});

describe("extractClientIp", () => {
  it("reads the first hop from x-forwarded-for and falls back to req.ip", () => {
    assert.equal(extractClientIp("203.0.113.10, 10.0.0.1", "10.0.0.2"), "203.0.113.10");
    assert.equal(extractClientIp(undefined, "198.51.100.5"), "198.51.100.5");
    assert.equal(extractClientIp(undefined, undefined), null);
  });
});

describe("buildRateLimitKeys", () => {
  it("hashes IP and email with SHA-256 and sets TTL expiresAt past bucket end", () => {
    const fixedNow = 1_700_000_123_000;
    const expectedBucket = Math.floor(fixedNow / HOUR_MS);
    const ip = "203.0.113.42";
    const email = "ops@company.com";

    const keys = buildRateLimitKeys(ip, email, fixedNow);
    assert.equal(keys.bucket, expectedBucket);
    assert.equal(keys.globalDocId, `global_${expectedBucket}`);
    assert.ok(keys.ipDocId && keys.ipDocId.startsWith("ip_") && keys.ipDocId.endsWith(`_${expectedBucket}`));
    assert.ok(keys.emailDocId.startsWith("email_") && keys.emailDocId.endsWith(`_${expectedBucket}`));

    // Raw IP and email must never appear in limiter doc IDs.
    assert.equal(keys.ipDocId?.includes(ip), false);
    assert.equal(keys.emailDocId.includes(email), false);

    // Deterministic for same inputs within the same hour bucket.
    const keys2 = buildRateLimitKeys(ip, email, fixedNow + 5000);
    assert.equal(keys2.ipDocId, keys.ipDocId);
    assert.equal(keys2.emailDocId, keys.emailDocId);

    // expiresAt must be 2 hours after bucket start.
    assert.equal(keys.expiresAt.getTime(), expectedBucket * HOUR_MS + LIMITER_TTL_MS);
  });
});

describe("validateDemoLeadPayload", () => {
  it("accepts a valid payload and defaults preferred_time to anytime", () => {
    const res = validateDemoLeadPayload({
      name: "Ahmed Mahmoud",
      company: "Al Noor Distribution",
      country: "EG",
      phone: "01000000000",
      email: "Ahmed+demo@AlNoor.com",
      team_size: "16-50",
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.preferred_time, "anytime");
      assert.equal(res.data.email, "ahmed+demo@alnoor.com");
      assert.equal(res.data.normalizedEmail, "ahmed@alnoor.com");
    }
  });

  it("rejects honeypot submissions", () => {
    const res = validateDemoLeadPayload({
      name: "Bot",
      company: "Spam Co",
      country: "EG",
      phone: "01000000000",
      email: "bot@spam.com",
      team_size: "1-15",
      website: "https://spam.example",
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.status, 400);
      assert.equal(res.fields, undefined);
    }
  });

  it("returns field errors for invalid inputs", () => {
    const res = validateDemoLeadPayload({
      name: "A",
      company: "",
      country: "US",
      phone: "123",
      email: "not-an-email",
      team_size: "999",
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.status, 400);
      assert.ok(res.fields?.name);
      assert.ok(res.fields?.company);
      assert.ok(res.fields?.country);
      assert.ok(res.fields?.phone);
      assert.ok(res.fields?.email);
      assert.ok(res.fields?.team_size);
    }
  });
});
