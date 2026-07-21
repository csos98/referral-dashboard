-- Run this once in your Supabase project's SQL Editor
-- (Dashboard -> SQL Editor -> New query -> paste -> Run)

create extension if not exists pgcrypto;

create table if not exists referral_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  category text not null default 'other',
  phone text,
  email text,
  notes text,
  referrals_sent integer not null default 0,
  referrals_closed integer not null default 0,
  last_contact date,
  created_at timestamptz not null default now()
);

create table if not exists dashboard_settings (
  key text primary key,
  value text
);

alter table referral_partners enable row level security;
alter table dashboard_settings enable row level security;

-- SECURITY MODEL: only logged-in (authenticated) users can read or write.
-- Nobody can access this data — not even via the API directly — without
-- signing in first. Create your login user in Supabase under
-- Authentication -> Users -> Add user (see README for details). This app
-- has no public sign-up form, so only accounts you create manually can log in.

drop policy if exists "anon full access partners" on referral_partners;
drop policy if exists "anon full access settings" on dashboard_settings;

drop policy if exists "authenticated full access partners" on referral_partners;
create policy "authenticated full access partners" on referral_partners
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "authenticated full access settings" on dashboard_settings;
create policy "authenticated full access settings" on dashboard_settings
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
