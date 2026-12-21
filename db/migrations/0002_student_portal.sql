-- My MIHE student portal (Dec 2026).
-- Records side: units, study plan, assessments, timetable activities, holds.
-- Engagement side: announcements, events, student tasks, wellbeing check-ins.
-- Data is seeded by db/portal-seed.ts (synthetic only).

create table units (
  code text primary key,
  name text not null,
  programme_id text not null references programmes(id),
  credit_points integer not null default 12,
  core boolean not null default true,
  prerequisites text[] not null default '{}'
);

create table study_periods (
  id text primary key,                         -- e.g. 2026-T3
  label text not null,
  starts_on date not null,
  census_on date not null,
  last_withdraw_on date not null,              -- last day to withdraw without a fail grade
  ends_on date not null
);

create table enrolments (
  id bigserial primary key,
  student_id text not null references students(id),
  unit_code text not null references units(code),
  period_id text not null references study_periods(id),
  status text not null check (status in ('planned','enrolled','passed','failed','withdrawn')),
  mark integer check (mark between 0 and 100),
  grade text check (grade in ('HD','D','C','P','N','WN')),
  updated_at timestamptz not null default now(),
  unique (student_id, unit_code, period_id)
);
create index enrolments_student on enrolments(student_id);

create table assessments (
  id text primary key,
  unit_code text not null references units(code),
  period_id text not null references study_periods(id),
  title text not null,
  weight integer not null check (weight between 1 and 100),
  due_at timestamptz not null
);

create table assessment_results (
  student_id text not null references students(id),
  assessment_id text not null references assessments(id),
  mark integer not null check (mark between 0 and 100),
  primary key (student_id, assessment_id)
);

create table class_activities (
  id text primary key,
  unit_code text not null references units(code),
  period_id text not null references study_periods(id),
  kind text not null check (kind in ('lecture','tutorial','lab','workshop')),
  weekday integer not null check (weekday between 1 and 5),   -- 1 = Monday
  starts time not null,
  ends time not null,
  room text not null,
  campus_id text not null references campuses(id),
  capacity integer not null,
  check (ends > starts)
);

create table class_registrations (
  student_id text not null references students(id),
  activity_id text not null references class_activities(id),
  registered_at timestamptz not null default now(),
  primary key (student_id, activity_id)
);

create table holds (
  id text primary key,
  student_id text not null references students(id),
  reason text not null,
  blocks text not null,                        -- e.g. 'results', 'enrolment'
  how_to_clear text not null,
  cleared_at timestamptz
);

create table student_tasks (
  id text primary key,
  student_id text not null references students(id),
  title text not null,
  detail text not null default '',
  source text not null default 'MIHE',         -- MIHE, Registry, a unit code, or 'Personal'
  mandatory boolean not null default false,
  blocks_enrolment boolean not null default false,
  action_label text,
  action_kind text check (action_kind in ('accept_agreement','confirm_details')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index student_tasks_student on student_tasks(student_id);

create table announcements (
  id text primary key,
  title text not null,
  body text not null,
  source text not null,
  programme_id text references programmes(id),  -- null = everyone
  pinned boolean not null default false,
  important boolean not null default false,
  published_at timestamptz not null default now()
);

create table announcement_reads (
  user_id text not null references users(id),
  announcement_id text not null references announcements(id),
  read_at timestamptz not null default now(),
  primary key (user_id, announcement_id)
);

create table portal_events (
  id text primary key,
  title text not null,
  category text not null,
  description text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text not null,
  capacity integer not null check (capacity > 0)
);

create table event_rsvps (
  user_id text not null references users(id),
  event_id text not null references portal_events(id),
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

create table wellbeing_checkins (
  id bigserial primary key,
  student_id text not null references students(id),
  mood integer not null check (mood between 1 and 5),
  created_at timestamptz not null default now()
);
