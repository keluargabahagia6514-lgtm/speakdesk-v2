-- ============================================
-- SpeakDesk — schema.sql (PostgreSQL / Supabase)
-- ============================================

-- Profil pengguna (melengkapi auth.users)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  nim text unique,
  role text not null check (role in ('student','lecturer','validator')),
  created_at timestamptz not null default now()
);

create table units (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  scenario_type text not null check (scenario_type in
    ('debugging','project_update','error_report','client_meeting','code_review')),
  description text not null default '',
  prompt text not null,
  audio_path text not null default '',
  transcript text,
  order_index int not null default 0,
  is_published boolean not null default false,
  max_record_seconds int not null default 90,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units(id) on delete cascade,
  question_text text not null,
  order_index int not null default 0
);

create table question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  option_text text not null,
  is_correct boolean not null default false
);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references units(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  status text not null default 'in_progress'
    check (status in ('in_progress','submitted','reviewed')),
  listening_done boolean not null default false,
  replay_count int not null default 0,
  record_retry_count int not null default 0,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (unit_id, student_id)
);

create table quiz_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references attempts(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  option_id uuid not null references question_options(id),
  is_correct boolean not null,
  unique (attempt_id, question_id)
);

create table recordings (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references attempts(id) on delete cascade,
  file_path text not null,
  duration_seconds numeric,
  mime_type text not null default 'audio/webm',
  created_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references attempts(id) on delete cascade,
  reviewer_id uuid not null references profiles(id),
  score_comprehension int not null check (score_comprehension between 1 and 4),
  score_vocabulary int not null check (score_vocabulary between 1 and 4),
  score_fluency int not null check (score_fluency between 1 and 4),
  score_task int not null check (score_task between 1 and 4),
  total_score int generated always as
    (score_comprehension + score_vocabulary + score_fluency + score_task) stored,
  comment text not null default '',
  reviewed_at timestamptz not null default now()
);

create table activity_logs (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id) on delete set null,
  attempt_id uuid,
  event text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

-- ============================================
-- RLS
-- ============================================
alter table profiles enable row level security;
alter table units enable row level security;
alter table questions enable row level security;
alter table question_options enable row level security;
alter table attempts enable row level security;
alter table quiz_answers enable row level security;
alter table recordings enable row level security;
alter table reviews enable row level security;
alter table activity_logs enable row level security;

create or replace function is_lecturer() returns boolean
language sql stable security definer as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('lecturer','validator')
  );
$$;

-- profiles
create policy "read own profile" on profiles for select
  using (id = auth.uid() or is_lecturer());

-- units: student baca yang published, lecturer full
create policy "students read published units" on units for select
  using (is_published = true or is_lecturer());
create policy "lecturer manage units" on units for all
  using (is_lecturer()) with check (is_lecturer());

-- questions & options mengikuti unit
create policy "read questions" on questions for select using (
  is_lecturer() or exists (
    select 1 from units u where u.id = unit_id and u.is_published));
create policy "lecturer manage questions" on questions for all
  using (is_lecturer()) with check (is_lecturer());
create policy "read options" on question_options for select using (
  is_lecturer() or exists (
    select 1 from questions q join units u on u.id = q.unit_id
    where q.id = question_id and u.is_published));
create policy "lecturer manage options" on question_options for all
  using (is_lecturer()) with check (is_lecturer());

-- attempts
create policy "student own attempts" on attempts for select
  using (student_id = auth.uid() or is_lecturer());
create policy "student create attempt" on attempts for insert
  with check (student_id = auth.uid());
create policy "student update own attempt" on attempts for update
  using (student_id = auth.uid()) with check (student_id = auth.uid());

-- quiz_answers
create policy "own quiz answers" on quiz_answers for select using (
  is_lecturer() or exists (
    select 1 from attempts a where a.id = attempt_id and a.student_id = auth.uid()));
create policy "insert own quiz answers" on quiz_answers for insert with check (
  exists (select 1 from attempts a
    where a.id = attempt_id and a.student_id = auth.uid()));

-- recordings
create policy "own recordings" on recordings for select using (
  is_lecturer() or exists (
    select 1 from attempts a where a.id = attempt_id and a.student_id = auth.uid()));
create policy "insert own recording" on recordings for insert with check (
  exists (select 1 from attempts a
    where a.id = attempt_id and a.student_id = auth.uid()));

-- reviews
create policy "read review of own attempt" on reviews for select using (
  is_lecturer() or exists (
    select 1 from attempts a where a.id = attempt_id and a.student_id = auth.uid()));
create policy "lecturer write review" on reviews for all
  using (is_lecturer()) with check (is_lecturer());

-- activity_logs
create policy "insert own log" on activity_logs for insert
  with check (user_id = auth.uid());
create policy "lecturer read logs" on activity_logs for select
  using (is_lecturer());
