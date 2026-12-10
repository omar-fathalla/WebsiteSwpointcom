import assert from "node:assert/strict";
import test from "node:test";
import { escapeHtml, sanitizeHeaderValue } from "./email_utils.ts";

test("escapeHtml escapes all HTML-significant characters", () => {
  assert.equal(
    escapeHtml(`<script>alert("x" & 'y')</script>`),
    "&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;",
  );
});

test("sanitizeHeaderValue strips CR and LF sequences and trims whitespace", () => {
  assert.equal(
    sanitizeHeaderValue("  Alice\r\nBcc: evil@example.com\n  "),
    "Alice Bcc: evil@example.com",
  );
});
