-- MIHE ONE — Stage 1 institutional foundation.
-- Portable PostgreSQL (runs on PGlite in development and on managed Postgres in production).

-- ───────────────────────── Organisation ─────────────────────────
create table campuses (
  id text primary key,
  name text not null,
  address text not null,
  approved_capacity integer not null check (approved_capacity >= 0)
);

create table departments (
  id text primary key,
  name text not null,
  domain text not null
);

create table rooms (
  id text primary key,
  campus_id text not null references campuses(id),
  name text not null,
  capacity integer not null,
  kind text not null
);

-- ───────────────────────── Identity ─────────────────────────
create table users (
  id text primary key,
  full_name text not null,
  email text not null unique,
  role text not null,
  title text not null,
  department_id text references departments(id),
  campus_id text references campuses(id),
  student_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Academic + student records ─────────────────────────
create table programmes (
  id text primary key,
  code text not null unique,
  name text not null,
  level text not null,
  total_units integer not null
);

create table agencies (
  id text primary key,
  name text not null,
  country text not null,
  status text not null check (status in ('prospective','under_review','approved','suspended','terminated')),
  agreement_expires date,
  next_review date
);

create table students (
  id text primary key,                         -- MIHE-26xxxx
  full_name text not null,
  email text not null,
  programme_id text not null references programmes(id),
  campus_id text not null references campuses(id),
  agency_id text references agencies(id),
  adviser_id text references users(id),
  status text not null check (status in ('active','on_leave','completed','withdrawn')),
  academic_standing text not null check (academic_standing in ('satisfactory','monitoring','at_risk')),
  units_completed integer not null default 0,
  commenced_on date not null,
  international boolean not null default true
);

create table applications (
  id text primary key,
  applicant_name text not null,
  programme_id text not null references programmes(id),
  agency_id text references agencies(id),
  stage text not null check (stage in ('received','documents','assessment','offer','accepted','enrolled','declined','withdrawn')),
  submitted_at timestamptz not null
);

create table invoices (
  id text primary key,
  student_id text not null references students(id),
  description text not null,
  amount_cents bigint not null check (amount_cents >= 0),
  paid_cents bigint not null default 0 check (paid_cents >= 0),
  due_on date not null,
  issued_at timestamptz not null default now()
);

-- Confidential domain: wellbeing / support interventions. Read only with students.confidential.
create table support_interventions (
  id uuid primary key default gen_random_uuid(),
  student_id text not null references students(id),
  kind text not null,
  summary text not null,
  confidential boolean not null default false,
  created_by text references users(id),
  created_at timestamptz not null default now()
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  subject_type text not null,
  subject_id text not null,
  source text not null,
  title text not null,
  detail text,
  occurred_at timestamptz not null default now()
);
create index activities_subject on activities(subject_type, subject_id, occurred_at desc);

-- ───────────────────────── MIHE Connect (service desk) ─────────────────────────
create table service_categories (
  id text primary key,
  name text not null,
  team text not null,
  sla_hours integer not null,
  sensitive boolean not null default false
);

create sequence case_number_seq start 1001;
create table cases (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('MC-' || nextval('case_number_seq')),
  student_id text references students(id),
  category_id text not null references service_categories(id),
  subject text not null,
  description text not null,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'new' check (status in ('new','in_progress','awaiting_student','resolved','closed')),
  assigned_team text not null,
  assignee_id text references users(id),
  created_by text references users(id),
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id),
  author_id text references users(id),
  body text not null,
  internal boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Shared: tasks, approvals, notifications ─────────────────────────
create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  detail text,
  team text,
  assignee_id text references users(id),
  status text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  subject_type text,
  subject_id text,
  source text not null default 'manual',
  execution_id uuid,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_by text references users(id)
);
create index tasks_open on tasks(status, due_at);

create table approvals (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  detail text,
  amount_cents bigint,
  required_permission text not null,
  subject_type text,
  subject_id text,
  requested_by text not null references users(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  decided_by text references users(id),
  decision_note text,
  execution_id uuid,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  -- Maker-checker: the requester can never be the decider.
  constraint approvals_maker_checker check (decided_by is null or decided_by <> requested_by)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id text references users(id),
  recipient_label text,
  channel text not null check (channel in ('in_app','email_simulated','sms_simulated')),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Append-only audit trail.
create table audit_log (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  actor_id text,
  actor_label text not null,
  action text not null,
  subject_type text,
  subject_id text,
  detail jsonb not null default '{}'::jsonb
);
create or replace function audit_log_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit_log is append-only'; end $$;
create trigger audit_log_no_update before update or delete on audit_log
  for each row execute function audit_log_immutable();

-- ───────────────────────── MIHE Automate ─────────────────────────
create table integrations (
  id text primary key,
  name text not null,
  mode text not null default 'mock' check (mode in ('mock','live')),
  healthy boolean not null default true,
  last_checked_at timestamptz not null default now()
);

create table workflow_definitions (
  id text primary key,
  name text not null,
  description text not null,
  trigger_event text not null,
  version integer not null default 1,
  enabled boolean not null default true,
  automation_level text not null check (automation_level in ('L1','L2','L3','L4')),
  owner_department text references departments(id),
  steps jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  idempotency_key text not null unique,
  payload jsonb not null,
  actor_id text,
  occurred_at timestamptz not null default now()
);

create table workflow_executions (
  id uuid primary key default gen_random_uuid(),
  workflow_id text not null references workflow_definitions(id),
  workflow_version integer not null,
  event_id uuid not null references events(id),
  status text not null check (status in ('running','waiting_approval','completed','failed','skipped')),
  current_step integer not null default 0,
  attempts integer not null default 0,
  last_error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- One execution per workflow per event: duplicate events can never double-run a workflow.
  unique (workflow_id, event_id)
);

create table workflow_step_logs (
  id bigserial primary key,
  execution_id uuid not null references workflow_executions(id),
  step_index integer not null,
  step_type text not null,
  status text not null check (status in ('ok','failed','waiting','skipped')),
  message text not null,
  occurred_at timestamptz not null default now()
);

-- ───────────────────────── Campus ─────────────────────────
create table assets (
  id text primary key,
  room_id text not null references rooms(id),
  name text not null,
  category text not null,
  status text not null default 'operational' check (status in ('operational','fault','maintenance','retired'))
);

-- ───────────────────────── Governance ─────────────────────────
create table obligations (
  id text primary key,
  title text not null,
  source text not null,
  owner_id text references users(id),
  due_on date not null,
  status text not null default 'open' check (status in ('open','in_progress','evidence_submitted','complete')),
  evidence_count integer not null default 0,
  notes text
);

create table risks (
  id text primary key,
  title text not null,
  category text not null,
  likelihood integer not null check (likelihood between 1 and 5),
  impact integer not null check (impact between 1 and 5),
  owner_id text references users(id),
  treatment text not null,
  status text not null default 'open' check (status in ('open','treating','accepted','closed')),
  reviewed_on date not null
);

-- Automated decision register (Privacy Act transparency, from 10 Dec 2026).
create table automated_decisions (
  id text primary key,
  name text not null,
  workflow_id text references workflow_definitions(id),
  information_used text not null,
  ai_involvement text not null,
  human_oversight text not null,
  significant_effect boolean not null
);
