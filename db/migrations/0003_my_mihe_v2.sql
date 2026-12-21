-- My MIHE, combined portal (Dec 2026): the Base44 design's extra features, stored for real.
-- Profile and preferences, communities, study spaces, documents, receipts, messages,
-- richer tasks, event waitlists and baseline counts for demo realism.
-- Data is seeded by db/portal-seed.ts (seedPortalV2, synthetic only).

create table student_profiles (
  student_id text primary key references students(id),
  preferred_name text,
  date_of_birth date,
  mobile text,
  address text,
  visa_type text,
  visa_expiry date,
  emergency_name text,
  emergency_relation text,
  emergency_phone text,
  attendance_pct integer check (attendance_pct between 0 and 100),
  starred_links text[] not null default '{}',
  widget_layout jsonb,                          -- null = default layout
  settings jsonb,                               -- null = default settings
  updated_at timestamptz not null default now()
);

alter table student_tasks add column category text not null default 'General';
alter table student_tasks add column important boolean not null default false;
alter table student_tasks add column pathway text;
alter table student_tasks add column step integer;
alter table student_tasks add column cta_path text;

-- Seats taken by students outside the demo, so counts look realistic.
alter table portal_events add column base_going integer not null default 0;
alter table event_rsvps add column waitlisted boolean not null default false;
alter table class_activities add column base_taken integer not null default 0;

create table communities (
  id text primary key,
  name text not null,
  description text not null,
  category text not null,
  base_members integer not null default 0
);

create table community_members (
  user_id text not null references users(id),
  community_id text not null references communities(id),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (user_id, community_id)
);

create table community_posts (
  id text primary key,
  community_id text not null references communities(id),
  author_user_id text references users(id),     -- null = seeded post from another student
  author_label text not null,
  body text not null,
  base_reactions integer not null default 0,
  comments integer not null default 0,
  created_at timestamptz not null default now()
);

create table post_reactions (
  user_id text not null references users(id),
  post_id text not null references community_posts(id),
  primary key (user_id, post_id)
);

create table student_documents (
  id text primary key,
  student_id text not null references students(id),
  title text not null,
  type text not null,
  official boolean not null default false,
  issued_at timestamptz not null default now()
);

-- Payments recorded against invoices. Demo checkout only: no money moves.
create table receipts (
  id text primary key,
  student_id text not null references students(id),
  number text not null unique,
  channel text not null,
  amount_cents integer not null check (amount_cents > 0),
  description text not null,
  paid_at timestamptz not null default now()
);

create table study_spaces (
  id text primary key,
  name text not null,
  campus text not null,
  seats integer not null check (seats > 0),
  base_occupied integer not null default 0,
  quiet boolean not null default false,
  computers boolean not null default false,
  bookable boolean not null default false
);

create table space_bookings (
  id bigserial primary key,
  space_id text not null references study_spaces(id),
  student_id text not null references students(id),
  slot text not null,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create unique index space_bookings_one_active on space_bookings(space_id, student_id) where cancelled_at is null;

create table conversations (
  id text primary key,
  student_id text not null references students(id),
  name text not null,
  role text not null
);

create table conversation_messages (
  id bigserial primary key,
  conversation_id text not null references conversations(id),
  from_student boolean not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index conversation_messages_conv on conversation_messages(conversation_id, created_at);
