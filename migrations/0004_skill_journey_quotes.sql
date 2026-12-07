-- RENAVIS: skill journey entries, your own quotes, and the one-time settings merge flag.
-- Not yet run against a live database. Uploaded files and photos are NOT stored here: today they live
-- in the browser (IndexedDB). Moving them to Supabase Storage is a later step; attachments keep only name, size and type.

create table if not exists public.skill_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  date date not null,
  minutes integer check (minutes is null or (minutes >= 0 and minutes <= 1440)),
  blocks jsonb not null default '[]'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, skill_id, date)
);
create index if not exists skill_logs_user_date_idx on public.skill_logs (user_id, date);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  author text not null,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.skill_logs enable row level security;
alter table public.quotes enable row level security;
create policy skill_logs_own on public.skill_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy quotes_own on public.quotes for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.user_settings add column if not exists fit_extras_at timestamptz;

create trigger skill_logs_set_updated_at before update on public.skill_logs for each row execute function public.set_updated_at();
create trigger quotes_set_updated_at before update on public.quotes for each row execute function public.set_updated_at();
