-- RENAVIS: year/month/week targets and savings goals. Not yet run against a live database.
-- Skills now use three categories entered by the user: Hard skill, Soft skill, Knowledge.

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  period text not null check (period in ('year', 'month', 'week')),
  period_key text not null,
  done boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists goals_user_period_idx on public.goals (user_id, period, period_key);

create table if not exists public.savings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  target_amount numeric not null default 0 check (target_amount >= 0),
  saved_amount numeric not null default 0 check (saved_amount >= 0),
  target_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.goals enable row level security;
alter table public.savings enable row level security;
create policy goals_own on public.goals for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy savings_own on public.savings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.user_settings add column if not exists skill_lab_reset_at timestamptz;

create trigger goals_set_updated_at before update on public.goals for each row execute function public.set_updated_at();
create trigger savings_set_updated_at before update on public.savings for each row execute function public.set_updated_at();
