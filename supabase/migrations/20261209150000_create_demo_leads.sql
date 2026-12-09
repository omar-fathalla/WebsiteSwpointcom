-- Migration: Create demo_leads table, alert deduplication table, and atomic rate-limited RPC
-- RLS is enabled with no public policies so all reads/writes go through the
-- demo-lead Edge Function using SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.demo_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  company text not null check (char_length(company) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 30),
  email text not null check (char_length(email) between 5 and 254),
  normalized_email text not null check (char_length(normalized_email) between 5 and 254),
  team_size text not null check (team_size in ('1-15', '16-50', '51-150', '151-500', '500+')),
  country text not null check (country in ('EG', 'AE')),
  preferred_time text not null default 'anytime' check (preferred_time in ('morning', 'afternoon', 'evening', 'anytime')),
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
comment on column public.demo_leads.client_ip is 'Client IP captured for rate limiting; purge/nullify after 90 days per data retention policy.';
comment on column public.demo_leads.user_agent is 'Request User-Agent captured for abuse diagnostics; purge/nullify after 90 days per data retention policy.';

create index if not exists demo_leads_created_at_idx
  on public.demo_leads (created_at desc);

create index if not exists demo_leads_ip_created_at_idx
  on public.demo_leads (client_ip, created_at desc)
  where client_ip is not null;

create index if not exists demo_leads_normalized_email_created_at_idx
  on public.demo_leads (normalized_email, created_at desc);

alter table public.demo_leads enable row level security;
revoke all on table public.demo_leads from public, anon, authenticated;

-- Tracks operational alerts (e.g. global hourly cap tripped) to prevent alert spam.
create table if not exists public.demo_lead_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_type text not null,
  created_at timestamptz not null default now(),
  details jsonb
);

create index if not exists demo_lead_alerts_type_created_idx
  on public.demo_lead_alerts (alert_type, created_at desc);

alter table public.demo_lead_alerts enable row level security;
revoke all on table public.demo_lead_alerts from public, anon, authenticated;

-- Atomic rate-limited insert RPC using a transaction-scoped advisory lock.
-- Enforces global hourly cap (100/hr), per-IP cap (5/hr), and per-normalized-email cap (3/hr).
create or replace function public.submit_demo_lead(
  p_name text,
  p_company text,
  p_phone text,
  p_email text,
  p_normalized_email text,
  p_team_size text,
  p_country text,
  p_preferred_time text,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_utm_term text default null,
  p_utm_content text default null,
  p_referrer text default null,
  p_landing_url text default null,
  p_client_ip text default null,
  p_user_agent text default null,
  p_global_limit integer default 100,
  p_ip_limit integer default 5,
  p_email_limit integer default 3,
  p_window_seconds integer default 3600
)
returns table (
  status text,
  lead_id uuid,
  should_alert boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window_start timestamptz := pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds);
  v_global_count integer;
  v_ip_count integer;
  v_email_count integer;
  v_recent_alert_count integer;
  v_lead_id uuid;
begin
  -- Serialize rate-limit checks + insert inside this transaction.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('public.demo_leads.rate_limit'));

  select count(*) into v_global_count
  from public.demo_leads
  where created_at >= v_window_start;

  if v_global_count >= p_global_limit then
    select count(*) into v_recent_alert_count
    from public.demo_lead_alerts
    where alert_type = 'global_hourly_cap'
      and created_at >= v_window_start;

    if v_recent_alert_count = 0 then
      insert into public.demo_lead_alerts (alert_type, details)
      values (
        'global_hourly_cap',
        pg_catalog.jsonb_build_object('count', v_global_count, 'limit', p_global_limit)
      );
      return query select 'global_rate_limited'::text, null::uuid, true;
    else
      return query select 'global_rate_limited'::text, null::uuid, false;
    end if;
    return;
  end if;

  if p_client_ip is not null then
    select count(*) into v_ip_count
    from public.demo_leads
    where client_ip = p_client_ip
      and created_at >= v_window_start;

    if v_ip_count >= p_ip_limit then
      return query select 'ip_rate_limited'::text, null::uuid, false;
      return;
    end if;
  end if;

  select count(*) into v_email_count
  from public.demo_leads
  where normalized_email = p_normalized_email
    and created_at >= v_window_start;

  if v_email_count >= p_email_limit then
    return query select 'email_rate_limited'::text, null::uuid, false;
    return;
  end if;

  insert into public.demo_leads (
    name,
    company,
    phone,
    email,
    normalized_email,
    team_size,
    country,
    preferred_time,
    utm_source,
    utm_medium,
    utm_campaign,
    utm_term,
    utm_content,
    referrer,
    landing_url,
    client_ip,
    user_agent
  )
  values (
    p_name,
    p_company,
    p_phone,
    p_email,
    p_normalized_email,
    p_team_size,
    p_country,
    coalesce(nullif(p_preferred_time, ''), 'anytime'),
    p_utm_source,
    p_utm_medium,
    p_utm_campaign,
    p_utm_term,
    p_utm_content,
    p_referrer,
    p_landing_url,
    p_client_ip,
    p_user_agent
  )
  returning id into v_lead_id;

  return query select 'ok'::text, v_lead_id, false;
end;
$$;

revoke all on function public.submit_demo_lead(
  text, text, text, text, text, text, text, text,
  text, text, text, text, text, text, text, text, text,
  integer, integer, integer, integer
) from public, anon, authenticated;

grant execute on function public.submit_demo_lead(
  text, text, text, text, text, text, text, text,
  text, text, text, text, text, text, text, text, text,
  integer, integer, integer, integer
) to service_role;
