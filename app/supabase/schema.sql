-- Digifluence Work Tracker — Supabase schema
-- Run once in the Supabase SQL editor (or via `supabase db push`).
-- Column names match src/lib/types.ts exactly; the app syncs whole rows.

create table if not exists settings (
  id text primary key,
  org_name text not null default 'Digifluence',
  cutoff_day int not null default 6,
  cutoff_time text not null default '16:00',
  locations jsonb not null default '["Office","Work From Home","College"]',
  default_location text not null default 'Office',
  retro_leave_days int not null default 7,
  ticket_flag_days int not null default 5,
  lock_reminder_hours int not null default 24,
  show_weekend boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists employees (
  id text primary key,
  code text not null,
  name text not null,
  email text not null default '',
  role text not null check (role in ('employee','admin')),
  status text not null check (status in ('active','offboarded')),
  default_location text not null,
  location_editable boolean not null default false,
  join_date date not null,
  offboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists templates (
  id text primary key,
  name text not null,
  stages jsonb not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id text primary key,
  code text not null,
  name text not null,
  description text not null default '',
  project_type text not null default '',
  template_id text not null,
  allocated_hours double precision not null check (allocated_hours > 0),
  start_date date,
  end_date date,
  status text not null check (status in ('active','archived')),
  stage_days jsonb not null default '{}',
  archived_at timestamptz,
  report jsonb,
  created_at timestamptz not null default now()
);

create table if not exists assignments (
  id text primary key,
  project_id text not null,
  employee_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists entries (
  id text primary key,
  employee_id text not null,
  date date not null,
  project_id text,
  category text,
  stage text,
  hours double precision not null check (hours > 0 and hours <= 8),
  description text not null default '',
  location text not null default '',
  deliverable text not null default '',
  stage_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text,
  updated_by_name text,
  updated_by_role text
);
create index if not exists entries_emp_date on entries (employee_id, date);
create index if not exists entries_project on entries (project_id);

create table if not exists leaves (
  id text primary key,
  employee_id text not null,
  type text not null,
  start_date date not null,
  end_date date not null,
  session text,
  reason text not null,
  notes text not null default '',
  status text not null check (status in ('Pending','Approved','Rejected')),
  admin_comment text not null default '',
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists corrections (
  id text primary key,
  employee_id text not null,
  entry_id text,
  kind text not null check (kind in ('edit','add','delete')),
  date date not null,
  original jsonb,
  proposed jsonb,
  reason text not null,
  status text not null check (status in ('Pending','Approved','Rejected')),
  admin_comment text not null default '',
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id text primary key,
  code text not null,
  employee_id text not null,
  category text not null,
  subject text not null,
  description text not null,
  screenshot text,
  status text not null check (status in ('Open','In Progress','Resolved','Closed')),
  priority text not null default 'Medium',
  assigned_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  closed_at timestamptz
);

create table if not exists ticket_messages (
  id text primary key,
  ticket_id text not null,
  author_id text not null,
  author_name text not null,
  author_role text not null,
  body text not null,
  internal boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists faqs (
  id text primary key,
  category text not null,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists applause (
  id text primary key,
  employee_id text not null,
  from_id text not null,
  from_name text not null,
  message text not null,
  badge text,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id text primary key,
  user_id text not null,
  kind text not null,
  title text not null,
  body text not null,
  link text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists audit (
  id text primary key,
  entity text not null,
  entity_id text not null,
  action text not null,
  actor_id text,
  actor_name text not null,
  actor_role text not null,
  details jsonb not null default '{}',
  at timestamptz not null default now()
);

create table if not exists cutoff_extensions (
  id text primary key,
  week_start date not null,
  until timestamptz not null,
  reason text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);

-- Applause is never edited or revoked once sent (Section 20).
create or replace function forbid_change() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' or (new.message, new.badge, new.employee_id) is distinct from (old.message, old.badge, old.employee_id) then
    raise exception 'Applause cannot be edited or revoked';
  end if;
  return new;
end $$;
drop trigger if exists applause_immutable on applause;
create trigger applause_immutable before update or delete on applause for each row execute function forbid_change();

-- PILOT ACCESS: tap-to-login has no passwords, so the anon key can read/write every table.
-- Replace these policies with auth-based ones before real (password/SSO) login goes live.
do $$
declare t text;
begin
  foreach t in array array['settings','employees','templates','projects','assignments','entries','leaves','corrections',
    'tickets','ticket_messages','faqs','applause','notifications','audit','cutoff_extensions'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists pilot_all on %I', t);
    execute format('create policy pilot_all on %I for all to anon, authenticated using (true) with check (true)', t);
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
