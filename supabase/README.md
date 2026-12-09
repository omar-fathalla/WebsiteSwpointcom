# Supabase Backend — Deploy Notes

This directory contains the database migration, Edge Functions, and configuration for `www.sw-point.com`:

- `config.toml` — configures `[functions.demo-lead] verify_jwt = false` without altering the existing `server` function settings.
- `migrations/20261209150000_create_demo_leads.sql` — creates `public.demo_leads`, `public.demo_lead_alerts`, and the atomic `public.submit_demo_lead(...)` RPC (using `pg_advisory_xact_lock` for global 100/hr, per-IP 5/hr, and per-normalized-email 3/hr caps). Row Level Security (RLS) is enabled and all privileges are revoked from `public`, `anon`, and `authenticated`.
- `functions/demo-lead/index.ts` — enforces strict `Origin` checks (rejects missing/disallowed origins; localhost only enabled when `ALLOW_LOCALHOST_CORS=true`), honeypot rejection, optional Cloudflare Turnstile verification (`TURNSTILE_ENABLED=true`), per-country Egypt/UAE phone validation, plus-addressing email normalization, atomic rate limiting via `submit_demo_lead`, and Resend email notifications to `support@sw-point.com`. A missing `RESEND_API_KEY` logs an alert and still saves the lead (`email_sent = false`) with a `200` response.
- `functions/server/index.tsx` — existing contact form Edge Function (updated to HTML-escape user input and remove Resend key logging).

## Environment Variables (Secrets)

| Variable | Required | Provided by | Used by |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Yes | Auto-injected by Supabase Edge Runtime | `demo-lead` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Auto-injected by Supabase Edge Runtime | `demo-lead` |
| `RESEND_API_KEY` | Recommended | Supabase Function Secret (existing) | `demo-lead`, `server` |
| `TURNSTILE_ENABLED` | Optional (`"true"` to enable; off by default) | Supabase Function Secret | `demo-lead` |
| `TURNSTILE_SECRET_KEY` | Required only when `TURNSTILE_ENABLED=true` | Supabase Function Secret | `demo-lead` |
| `ALLOW_LOCALHOST_CORS` | Optional (`"true"` for local dev only; off in production) | Supabase Function Secret | `demo-lead` |

> **Warning:** Do NOT set `TURNSTILE_ENABLED=true` until the Turnstile widget is on the page, otherwise every submission is blocked.

## Data Retention (`client_ip` & `user_agent`)

`public.demo_leads` stores `client_ip` and `user_agent` solely for rate limiting and abuse diagnostics. Purge (nullify) these fields after **90 days** via a scheduled job (e.g. `pg_cron`) or periodic maintenance query:

```sql
update public.demo_leads
set client_ip = null,
    user_agent = null
where created_at < now() - interval '90 days'
  and (client_ip is not null or user_agent is not null);
```

## Deploy Commands

Run these from the repository root after authenticating with the Supabase CLI (`supabase login`):

```bash
# 1. Link to the production project
supabase link --project-ref jothqlhfefptrgtvjqpr

# 2. Preview the migration before applying it
supabase db push --dry-run

# 3. Apply the demo_leads migration
supabase db push

# 4. Verify RESEND_API_KEY is configured (only run if rotating/setting it)
# supabase secrets set RESEND_API_KEY="re_..."

# 5. Deploy the new demo-lead Edge Function (verify_jwt = false is set in supabase/config.toml)
supabase functions deploy demo-lead

# 6. Redeploy the updated contact function
supabase functions deploy server
```

## Going Live with `/demo/`

Before indexing `/demo/` in search engines:
1. Change `<meta name="robots" content="noindex, nofollow" />` and `<meta name="googlebot" content="noindex, nofollow" />` in `public/demo/index.html` to `index, follow`.
2. Add `https://www.sw-point.com/demo/` to `public/sitemap.xml` (and the sitemap route in `supabase/functions/server/index.tsx` if used).
3. Consider adding a dedicated standalone privacy policy route if desired (currently `/demo/` links to the existing `/#privacy-policy` modal on `/`).
