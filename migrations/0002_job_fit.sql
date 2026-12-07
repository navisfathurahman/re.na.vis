-- RENAVIS: job fit. Adds pay, prestige and role-family fields to opportunities.
-- Fit preferences (weights, role families, salary bands, rates, org tiers) live in
-- user_settings.fit as JSON so they stay fully user-editable. Not yet run against a live database.

alter table public.opportunities
  add column if not exists salary_min numeric,
  add column if not exists salary_max numeric,
  add column if not exists salary_currency text not null default 'IDR',
  add column if not exists salary_period text not null default 'month' check (salary_period in ('month', 'year')),
  add column if not exists prestige_tier smallint check (prestige_tier between 1 and 5),
  add column if not exists role_family_id text;

alter table public.user_settings
  add column if not exists display_name text not null default 'Fathurahman Navis',
  add column if not exists fit jsonb;

create index if not exists opportunities_user_archived_idx on public.opportunities (user_id, archived);
