-- Migration: Create demo_leads table for Tashil /demo/ lead capture
-- RLS is enabled with no public policies so all reads/writes go through the
-- demo-lead Edge Function using SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.demo_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  company text not null check (char_length(company) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  email text not null check (char_length(email) between 5 and 254),
  team_size text not null check (team_size in ('1-15', '16-50', '51-150', '151-500', '500+')),
  country text not null check (country in ('EG', 'AE')),
  preferred_time text not null check (preferred_time in ('morning', 'afternoon', 'evening', 'anytime')),
  utm_source text check (utm_source is null or char_length(utm_source) <= 150),
  utm_medium text check (utm_medium is null or char_length(utm_medium) <= 150),
  utm_campaign text check (utm_campaign is null or char_length(utm_campaign) <= 150),
  utm_term text check (utm_term is null or char_length(utm_term) <= 150),
  utm_content text check (utm_content is null or char_length(utm_content) <= 150),
  referrer text check (referrer is null or char_length(referrer) <= 500),
  landing_url text check (landing_url is null or char_length(landing_url) <= 500),
  client_ip text check (client_ip is null or char_length(client_ip) <= 100),
  user_agent text check (user_agent is null or char_length(user_agent) <= 500),
  email_sent boolean not null default false,
  resend_email_id text
);

comment on table public.demo_leads is 'Demo requests submitted from www.sw-point.com/demo/ for Tashil.';

create index if not exists demo_leads_created_at_idx
  on public.demo_leads (created_at desc);

create index if not exists demo_leads_ip_created_at_idx
  on public.demo_leads (client_ip, created_at desc)
  where client_ip is not null;

create index if not exists demo_leads_email_created_at_idx
  on public.demo_leads (lower(email), created_at desc);

alter table public.demo_leads enable row level security;

-- Explicitly block all direct access for anon and authenticated roles.
revoke all on table public.demo_leads from public, anon, authenticated;
