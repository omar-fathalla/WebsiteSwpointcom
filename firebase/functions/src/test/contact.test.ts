import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildContactEmail } from "../contactMailer";
import {
  MAX_CONTACT_MESSAGE_LEN,
  MAX_CONTACT_NAME_LEN,
  validateContactPayload,
} from "../contactValidation";
import { SUPPORT_RECIPIENT } from "../mailer";

describe("validateContactPayload", () => {
  it("accepts a full valid contact payload", () => {
    const res = validateContactPayload({
      name: "  Alice Example  ",
      email: "  Alice+work@Example.COM ",
      phone: " +20 100 000 0000 ",
      company: " Acme FMCG (30 Delegates) ",
      projectType: "Tashil SaaS Pilot",
      message: "  Interested in a pilot next month.  ",
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.name, "Alice Example");
      assert.equal(res.data.email, "Alice+work@Example.COM");
      assert.equal(res.data.normalizedEmail, "alice@example.com");
      assert.equal(res.data.phone, "+20 100 000 0000");
      assert.equal(res.data.company, "Acme FMCG (30 Delegates)");
      assert.equal(res.data.projectType, "Tashil SaaS Pilot");
      assert.equal(res.data.message, "Interested in a pilot next month.");
    }
  });

  it("accepts a minimal payload with only name, email, and message", () => {
    const res = validateContactPayload({
      name: "Bo",
      email: "bo@example.com",
      message: "Hello!",
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.phone, null);
      assert.equal(res.data.company, null);
      assert.equal(res.data.projectType, null);
    }
  });

  it("rejects missing required fields", () => {
    const res = validateContactPayload({
      name: "Alice",
      email: "",
      message: "Hi",
    });

    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.status, 400);
      assert.match(res.error, /Missing required fields/);
    }
  });

  it("rejects invalid email addresses", () => {
    const res = validateContactPayload({
      name: "Alice",
      email: "not-an-email",
      message: "Hi",
    });

    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.status, 400);
      assert.match(res.error, /valid email/i);
    }
  });

  it("rejects oversized name or message", () => {
    const longName = validateContactPayload({
      name: "a".repeat(MAX_CONTACT_NAME_LEN + 1),
      email: "alice@example.com",
      message: "Hi",
    });
    assert.equal(longName.ok, false);

    const longMessage = validateContactPayload({
      name: "Alice",
      email: "alice@example.com",
      message: "x".repeat(MAX_CONTACT_MESSAGE_LEN + 1),
    });
    assert.equal(longMessage.ok, false);
  });

  it("rejects honeypot submissions", () => {
    const res = validateContactPayload({
      name: "Bot",
      email: "bot@spam.example",
      message: "Buy now",
      website: "https://spam.example",
    });

    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.status, 400);
    }
  });
});

describe("buildContactEmail", () => {
  it("escapes HTML in all fields, URL-encodes mailto, and strips CR/LF in headers", () => {
    const mail = buildContactEmail(
      {
        name: `  <b>Alice</b>\r\nBcc: evil@example.com  `,
        email: `user+tag&"x"@example.com\r\nBcc: evil@example.com`,
        normalizedEmail: "user@example.com",
        phone: `<img src=x onerror=alert(1)>`,
        company: `Acme & "Co"`,
        projectType: `Web <Platform>`,
        message: `<script>alert('xss')</script>\nLine 2`,
      },
      "Switch Point <support@sw-point.com>",
    );

    assert.deepEqual(mail.to, [SUPPORT_RECIPIENT]);
    assert.equal(mail.from, "Switch Point <support@sw-point.com>");

    // Header injection protection: no CR or LF in subject or replyTo
    assert.equal(/[\r\n]/.test(mail.subject), false);
    assert.equal(mail.replyTo !== undefined && /[\r\n]/.test(mail.replyTo), false);
    assert.equal(
      mail.subject,
      "New Project Enquiry from <b>Alice</b> Bcc: evil@example.com — Switch Point",
    );
    assert.equal(mail.replyTo, `user+tag&"x"@example.com Bcc: evil@example.com`);

    // HTML escaping in body
    assert.equal(mail.html.includes("<script>"), false);
    assert.equal(mail.html.includes("<img "), false);
    assert.equal(mail.html.includes("<b>Alice</b>"), false);
    assert.ok(mail.html.includes("&lt;b&gt;Alice&lt;/b&gt;"));
    assert.ok(mail.html.includes("&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;"));
    assert.ok(mail.html.includes("Acme &amp; &quot;Co&quot;"));
    assert.ok(mail.html.includes("Web &lt;Platform&gt;"));
    assert.ok(mail.html.includes("&lt;img src=x onerror=alert(1)&gt;"));

    // URL-encoded mailto href
    const expectedMailto = encodeURIComponent(
      `user+tag&"x"@example.com\r\nBcc: evil@example.com`,
    );
    assert.ok(mail.html.includes(`href="mailto:${expectedMailto}"`));
  });

  it("omits optional rows when phone, company, and projectType are null", () => {
    const mail = buildContactEmail(
      {
        name: "Jane Doe",
        email: "jane@example.com",
        normalizedEmail: "jane@example.com",
        phone: null,
        company: null,
        projectType: null,
        message: "Hello there",
      },
      "Switch Point <support@sw-point.com>",
    );

    assert.equal(mail.html.includes("Phone / WhatsApp"), false);
    assert.equal(mail.html.includes("Company / Fleet Size"), false);
    assert.equal(mail.html.includes("Project Type"), false);
    assert.ok(mail.html.includes("Jane Doe"));
    assert.ok(mail.html.includes(`href="mailto:${encodeURIComponent("jane@example.com")}"`));
  });
});
