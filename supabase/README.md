# Supabase Backend — Deploy Notes

This directory contains the database migration and Edge Functions for `www.sw-point.com`:

- `migrations/20261209150000_create_demo_leads.sql` — creates `public.demo_leads` with Row Level Security (RLS) enabled and all privileges revoked from `anon` and `authenticated` so inserts go exclusively through the `demo-lead` Edge Function using the service role.
- `functions/demo-lead/index.ts` — validates and rate-limits Tashil `/demo/` form submissions, stores them in `public.demo_leads`, and sends an HTML-escaped notification email to `support@sw-point.com` via Resend.
- `functions/server/index.tsx` — existing contact form Edge Function (updated to HTML-escape user input and remove Resend key logging).

## Required Environment Variables (Secrets)

| Variable | Provided by | Used by |
| --- | --- | --- |
| `RESEND_API_KEY` | Supabase Function Secret (existing) | `demo-lead`, `server` |
| `SUPABASE_URL` | Auto-injected by Supabase Edge Runtime | `demo-lead` |
| `SUPABASE_SERVICE_ROLE_KEY` | Auto-injected by Supabase Edge Runtime | `demo-lead` |

## Deploy Commands

Run these from the repository root after authenticating with the Supabase CLI (`supabase login`):

```bash
# 1. Link to the production project
supabase link --project-ref jothqlhfefptrgtvjqpr

# 2. Apply the demo_leads migration
supabase db push

# 3. Verify RESEND_API_KEY is configured (only run if rotating/setting it)
# supabase secrets set RESEND_API_KEY="re_..."

# 4. Deploy the new demo-lead Edge Function
supabase functions deploy demo-lead --no-verify-jwt

# 5. Redeploy the updated contact function
supabase functions deploy server
```

> **Note:** `--no-verify-jwt` allows public `/demo/` visitors to submit the form without a user session; the function enforces origin checks (CORS), honeypot rejection, strict field validation, and IP/email rate limiting. A `TODO` is left in `functions/demo-lead/index.ts` for adding Cloudflare Turnstile later.

## Going Live with `/demo/`

Before indexing `/demo/` in search engines:
1. Replace the placeholder blocks in the trust section of `public/demo/index.html` with approved client logos, metrics, and testimonials.
2. Change `<meta name="robots" content="noindex, nofollow" />` and `<meta name="googlebot" content="noindex, nofollow" />` in `public/demo/index.html` to `index, follow`.
3. Add `https://www.sw-point.com/demo/` to `public/sitemap.xml` (and the sitemap route in `supabase/functions/server/index.tsx` if used).
