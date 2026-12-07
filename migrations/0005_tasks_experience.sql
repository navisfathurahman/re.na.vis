-- Sophisticated tasks, goal steps and "years of experience asked" on jobs.
-- Not run yet: Supabase is not connected. The local app already stores these fields.

alter table public.tasks
  add column if not exists estimate_min integer check (estimate_min is null or (estimate_min >= 0 and estimate_min <= 1440)),
  add column if not exists subtasks jsonb not null default '[]'::jsonb;

alter table public.goals
  add column if not exists steps jsonb not null default '[]'::jsonb;

-- Minimum years of experience the posting asks for. null = not stated, 0 = fresh graduates welcome.
alter table public.opportunities
  add column if not exists min_years numeric(4,1) check (min_years is null or (min_years >= 0 and min_years <= 30));

create index if not exists opportunities_user_min_years_idx on public.opportunities (user_id, min_years);

-- The experience weight and limit live inside user_settings.fit (jsonb): { weights.experience, experience.maxYears, experience.unknownScore }.
-- The app fills defaults when they are missing, so no data change is needed.
