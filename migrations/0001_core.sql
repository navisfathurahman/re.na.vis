-- FIELDNOTES · migration 0001 · core tables (Stage 1)
-- Every table is owned by a user (user_id -> auth.users) and protected by row-level security,
-- so the app can move from single-user to multi-user without a schema change.
-- Later stages append further migrations (skill milestones, finance, venture, profile milestones...).

create extension if not exists pgcrypto;

-- shared trigger: keep updated_at fresh
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── user settings (one row per user) ─────────────────────────────
create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  home_mode text not null default 'opportunity' check (home_mode in ('opportunity','task')),
  home_mode_source text not null default 'manual' check (home_mode_source in ('manual','auto')),
  auto_switch boolean not null default false,
  career_phase text not null default 'Job Seeking' check (career_phase in (
    'Job Seeking','Employed & Growing','Studying','Freelancing / Remote Working',
    'Building My Venture','Independent / Leading Projects')),
  target_roles text[] not null default '{}',
  seeded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── projects ─────────────────────────────────────────────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  status text not null default 'Active' check (status in ('Active','On hold','Done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_status_idx on public.projects (user_id, status);

-- ── skills ───────────────────────────────────────────────────────
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null,
  classification text not null default 'acquire' check (classification in ('existing','strengthen','acquire')),
  description text,
  current_proficiency smallint check (current_proficiency between 1 and 5), -- null = not assessed
  target_proficiency smallint check (target_proficiency between 1 and 5),
  learning_status text not null default 'Planned' check (learning_status in ('Planned','Learning','Applying','Paused')),
  estimated_hours numeric check (estimated_hours >= 0),
  actual_hours numeric not null default 0 check (actual_hours >= 0),
  learning_deadline date,
  basis text,
  notes text,
  evidence_links text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);
create index skills_user_class_idx on public.skills (user_id, classification);
create index skills_user_status_idx on public.skills (user_id, learning_status);

-- ── opportunities ────────────────────────────────────────────────
create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  organization text not null,
  organization_website text,
  url text,
  category text not null,
  location text,
  country text,
  work_arrangement text check (work_arrangement in ('On-site','Hybrid','Remote')),
  employment_type text,
  compensation text,
  deadline date,
  description text,
  required_qualifications text,
  required_skills text[] not null default '{}',
  notes text,
  priority text not null default 'Medium' check (priority in ('Low','Medium','High','Critical')),
  status text not null default 'Saved' check (status in (
    'Saved','Researching','Preparing','Applied','Interview','Assessment',
    'Offer','Accepted','Rejected','Expired','Withdrawn')),
  follow_up_date date,
  archived boolean not null default false,
  scope text not null default 'domestic' check (scope in ('domestic','international')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index opportunities_user_status_idx on public.opportunities (user_id, status) where not archived;
create index opportunities_user_deadline_idx on public.opportunities (user_id, deadline) where not archived;
create index opportunities_user_created_idx on public.opportunities (user_id, created_at desc);

-- ── tasks ────────────────────────────────────────────────────────
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text,
  due_date date,
  priority text not null default 'Medium' check (priority in ('Low','Medium','High','Critical')),
  status text not null default 'To Do' check (status in ('To Do','In Progress','Completed')),
  category text,
  tags text[] not null default '{}',
  recurrence text not null default 'none' check (recurrence in ('none','daily','weekly','monthly')),
  project_id uuid references public.projects(id) on delete set null,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  skill_id uuid references public.skills(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_user_due_idx on public.tasks (user_id, due_date) where status <> 'Completed';
create index tasks_user_status_idx on public.tasks (user_id, status);
create index tasks_project_idx on public.tasks (project_id);
create index tasks_opportunity_idx on public.tasks (opportunity_id);
create index tasks_skill_idx on public.tasks (skill_id);

-- ── knowledge resources ──────────────────────────────────────────
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  url text,
  author text,
  publication_date date,
  type text not null,
  topic text,
  tags text[] not null default '{}',
  summary text,
  notes text,
  reading_status text not null default 'To Read' check (reading_status in ('To Read','Reading','Completed','Reference')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index resources_user_created_idx on public.resources (user_id, created_at desc);
create index resources_tags_idx on public.resources using gin (tags);

create table public.resource_skills (
  resource_id uuid not null references public.resources(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (resource_id, skill_id)
);
create table public.resource_opportunities (
  resource_id uuid not null references public.resources(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  primary key (resource_id, opportunity_id)
);

-- ── updated_at triggers + row-level security ─────────────────────
do $$
declare t text;
begin
  foreach t in array array['user_settings','projects','skills','opportunities','tasks','resources'] loop
    execute format('create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I_owner on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t, t);
  end loop;
end $$;

alter table public.resource_skills enable row level security;
create policy resource_skills_owner on public.resource_skills for all
  using (exists (select 1 from public.resources r where r.id = resource_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.resources r where r.id = resource_id and r.user_id = auth.uid()));

alter table public.resource_opportunities enable row level security;
create policy resource_opportunities_owner on public.resource_opportunities for all
  using (exists (select 1 from public.resources r where r.id = resource_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.resources r where r.id = resource_id and r.user_id = auth.uid()));
