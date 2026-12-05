-- eMitra Referral Workspace – initial schema (Plan v2 §11 core tables).
-- Money is stored in integer paise. Rates are numeric percent (e.g. 20.00).
-- Partner data isolation is enforced with row-level security.

create extension if not exists pgcrypto;

-- ── Identity & roles ────────────────────────────────────────────────────────
create type app_role as enum ('admin_owner', 'admin_staff', 'partner_owner', 'partner_subuser');
create type partner_status as enum ('pending_review', 'needs_info', 'active', 'suspended', 'deactivated');

create table partners (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,                       -- human partner ID, e.g. EM-0123
  centre_name text not null,
  district text,
  address text,
  owner_name text not null,
  owner_mobile text not null,
  upi_id text,
  bank_account_name text,
  bank_account_no text,
  bank_ifsc text,
  status partner_status not null default 'pending_review',
  status_reason text,
  minimum_settlement_paise bigint,                 -- null = use global
  created_at timestamptz not null default now()
  -- partners are deactivated, never deleted
);

create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  role app_role not null,
  partner_id uuid references partners,             -- required for partner roles
  full_name text,
  mobile text not null,
  active boolean not null default true,
  -- Staff: view_referrals, process_referrals, view_documents, manage_partners,
  --        manage_services_commission, handle_settlements, view_analytics
  -- Sub-user: create_referral, upload_documents, view_earnings (off by default), view_analytics
  permissions jsonb not null default '{}'::jsonb,
  language text not null default 'en' check (language in ('en','hi')),
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  check ((role in ('partner_owner','partner_subuser')) = (partner_id is not null))
);

-- Helpers used by RLS (security definer so they can read profiles).
create or replace function my_role() returns app_role language sql stable security definer set search_path = public as
  $$ select role from profiles where user_id = auth.uid() and active $$;
create or replace function my_partner() returns uuid language sql stable security definer set search_path = public as
  $$ select partner_id from profiles where user_id = auth.uid() and active $$;
create or replace function is_admin() returns boolean language sql stable as
  $$ select coalesce(my_role() in ('admin_owner','admin_staff'), false) $$;
create or replace function has_perm(p text) returns boolean language sql stable security definer set search_path = public as
  $$ select coalesce((select role = 'admin_owner' or role = 'partner_owner' or (permissions ->> p)::boolean
                      from profiles where user_id = auth.uid() and active), false) $$;

-- ── Settings ────────────────────────────────────────────────────────────────
create table settings (
  id boolean primary key default true check (id),  -- single row
  default_commission_rate numeric(5,2) not null default 20,
  minimum_settlement_paise bigint not null default 0,
  overdue_grace_days int not null default 3,
  partner_doc_access_days int not null default 90,
  archive_retention_days int,                       -- null = until admin deletes
  pause_referrals_when_overdue boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into settings default values;

-- ── Services, stages, documents, fields ─────────────────────────────────────
create table services (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_hi text,
  category text not null,
  service_fee_paise bigint not null check (service_fee_paise >= 0),
  government_fee_paise bigint not null default 0 check (government_fee_paise >= 0),
  turnaround_days int,
  default_commission_rate numeric(5,2) check (default_commission_rate between 0 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table stage_templates (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services on delete cascade,
  position int not null,
  name text not null,
  customer_label_en text not null,
  customer_label_hi text,
  notify_partner boolean not null default true,
  notify_customer boolean not null default false,
  unique (service_id, position)
);

create table document_requirements (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services on delete cascade,
  name_en text not null,
  name_hi text,
  required boolean not null default true,
  accepted_formats text[] not null default array['image/jpeg','image/png','application/pdf'],
  sample_path text,
  position int not null default 0
);

create table info_fields (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services on delete cascade,
  key text not null,                                -- e.g. vehicle_no, chassis_no
  label_en text not null,
  label_hi text,
  kind text not null check (kind in ('text','number','vehicle_no','chassis_no','date')),
  required boolean not null default true,
  position int not null default 0,
  unique (service_id, key)
);

-- ── Commission rules ────────────────────────────────────────────────────────
-- Precedence: partner+service > partner > service default > global.
create table commission_rules (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners,
  service_id uuid references services,             -- null = applies to all services
  rate numeric(5,2) not null check (rate between 0 and 100),
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create unique index commission_rules_uniq on commission_rules (partner_id, coalesce(service_id, '00000000-0000-0000-0000-000000000000'));

create or replace function resolve_rate(p_partner uuid, p_service uuid, out rate numeric, out source text)
language sql stable as $$
  select r.rate, r.source from (
    select rate, 'partner_service' as source, 1 as pri from commission_rules where partner_id = p_partner and service_id = p_service
    union all select rate, 'partner', 2 from commission_rules where partner_id = p_partner and service_id is null
    union all select default_commission_rate, 'service_default', 3 from services where id = p_service and default_commission_rate is not null
    union all select default_commission_rate, 'global', 4 from settings
  ) r order by r.pri limit 1
$$;

-- ── Referrals ───────────────────────────────────────────────────────────────
create type referral_status as enum (
  'draft','submitted','accepted','rejected','in_progress','needs_action',
  'completed','commission_confirmed','settled','cancelled');

create table referrals (
  id uuid primary key default gen_random_uuid(),
  ref_code text unique not null,                    -- e.g. EMR-24-000123
  partner_id uuid not null references partners,
  created_by uuid not null references auth.users,
  customer_name text not null,
  customer_mobile text not null,
  vehicle_no text,                                  -- normalised (A-Z0-9)
  status referral_status not null default 'draft',
  current_stage_id uuid references stage_templates,
  expected_completion date,
  delay_reason text,
  rejection_reason text,
  assigned_to uuid references auth.users,
  consent_given_at timestamptz,
  consent_text_version text,
  amount_collected_paise bigint,
  tracking_token text unique default encode(gen_random_bytes(12), 'hex'),
  submitted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or consent_given_at is not null)
);
create index on referrals (partner_id, status);
create index on referrals (vehicle_no);

-- Permanent financial snapshot per service line (never changes after submit).
create table referral_services (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references referrals on delete cascade,
  service_id uuid not null references services,
  service_name text not null,
  service_fee_paise bigint not null,
  government_fee_paise bigint not null,
  locked_rate numeric(5,2),                          -- set on submit
  rate_source text,
  commission_paise bigint,
  info jsonb not null default '{}'::jsonb            -- dynamic field values
);

-- Lock rates on submission (draft → submitted).
create or replace function lock_referral_rates() returns trigger language plpgsql as $$
begin
  if new.status = 'submitted' and old.status = 'draft' then
    update referral_services rs set
      locked_rate = r.rate, rate_source = r.source,
      commission_paise = round(rs.service_fee_paise * r.rate / 100)
    from (select rs2.id, (resolve_rate(new.partner_id, rs2.service_id)).* from referral_services rs2 where rs2.referral_id = new.id) r
    where rs.id = r.id;
    new.submitted_at := now();
  end if;
  return new;
end $$;
create trigger referrals_lock_rates before update of status on referrals
  for each row execute function lock_referral_rates();

create table referral_documents (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references referrals on delete cascade,
  requirement_id uuid references document_requirements,
  storage_path text not null,                       -- private bucket, signed URLs only
  status text not null default 'uploaded' check (status in ('uploaded','approved','reupload_requested','replaced')),
  rejection_reason text,
  replaces_id uuid references referral_documents,
  uploaded_by uuid references auth.users,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create table document_requests (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references referrals on delete cascade,
  requirement_id uuid references document_requirements,
  reason text not null,
  deadline date,
  resolved_at timestamptz,
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);

create table stage_history (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references referrals on delete cascade,
  stage_id uuid references stage_templates,
  status referral_status,
  customer_visible_label text,
  internal_note text,                               -- admin-only
  changed_by uuid references auth.users,
  created_at timestamptz not null default now()
);

create table referral_messages (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references referrals on delete cascade,
  sender uuid not null references auth.users,
  body text not null,
  created_at timestamptz not null default now()
);

-- ── Money ───────────────────────────────────────────────────────────────────
create type ledger_type as enum ('collection','commission','reversal','adjustment');
create type statement_status as enum ('generated','paid_by_partner','verified','settled','carried_forward');

create table commission_ledger (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners,
  referral_id uuid references referrals,
  type ledger_type not null,
  amount_paise bigint not null,                     -- signed effect on amount owed
  reason text,
  week_start date not null,                         -- Monday (IST)
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create index on commission_ledger (partner_id, week_start);

create table weekly_statements (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners,
  week_start date not null,
  collected_paise bigint not null,
  commission_paise bigint not null,
  reversals_paise bigint not null,
  adjustments_paise bigint not null default 0,
  brought_forward_paise bigint not null,
  net_paise bigint not null,
  status statement_status not null default 'generated',
  generated_at timestamptz not null default now(),
  due_at timestamptz not null,
  settled_at timestamptz,
  unique (partner_id, week_start)
);

create table settlement_payments (
  id uuid primary key default gen_random_uuid(),
  statement_id uuid not null references weekly_statements,
  partner_id uuid not null references partners,
  amount_paise bigint not null,
  utr text not null,
  proof_path text,
  status text not null default 'submitted' check (status in ('submitted','verified','rejected')),
  rejection_reason text,
  submitted_by uuid references auth.users,
  verified_by uuid references auth.users,
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create table monthly_summaries (
  partner_id uuid not null references partners,
  month date not null,                              -- first of month
  referrals_submitted int not null default 0,
  referrals_completed int not null default 0,
  referrals_rejected int not null default 0,
  service_fees_paise bigint not null default 0,
  government_fees_paise bigint not null default 0,
  commission_paise bigint not null default 0,
  primary key (partner_id, month)
);

-- ── Notifications, announcements, audit ─────────────────────────────────────
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  kind text not null,                               -- stage_change, doc_request, settlement, announcement…
  title text not null,
  body text,
  url text,
  needs_action boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create table announcement_views (
  announcement_id uuid references announcements on delete cascade,
  user_id uuid references auth.users,
  seen_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users,
  action text not null,                             -- doc.view, doc.upload, doc.download, rate.change…
  entity text not null,
  entity_id uuid,
  reason text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table archive_access_requests (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references referrals,
  requested_by uuid not null references auth.users,
  reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references auth.users,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── Row-level security ──────────────────────────────────────────────────────
alter table partners enable row level security;
alter table profiles enable row level security;
alter table settings enable row level security;
alter table services enable row level security;
alter table stage_templates enable row level security;
alter table document_requirements enable row level security;
alter table info_fields enable row level security;
alter table commission_rules enable row level security;
alter table referrals enable row level security;
alter table referral_services enable row level security;
alter table referral_documents enable row level security;
alter table document_requests enable row level security;
alter table stage_history enable row level security;
alter table referral_messages enable row level security;
alter table commission_ledger enable row level security;
alter table weekly_statements enable row level security;
alter table settlement_payments enable row level security;
alter table monthly_summaries enable row level security;
alter table notifications enable row level security;
alter table announcements enable row level security;
alter table announcement_views enable row level security;
alter table audit_log enable row level security;
alter table archive_access_requests enable row level security;

-- Admin/staff see everything (fine-grained staff permissions enforced in policies below where it matters).
create policy admin_read_partners on partners for select using (is_admin());
create policy admin_write_partners on partners for all using (is_admin() and has_perm('manage_partners'))
  with check (is_admin() and has_perm('manage_partners'));
create policy own_partner on partners for select using (id = my_partner());

create policy self_profile on profiles for select using (user_id = auth.uid() or is_admin()
  or (my_role() = 'partner_owner' and partner_id = my_partner()));
create policy owner_manages_subusers on profiles for all
  using (my_role() = 'partner_owner' and partner_id = my_partner() and role = 'partner_subuser')
  with check (my_role() = 'partner_owner' and partner_id = my_partner() and role = 'partner_subuser');
create policy admin_manages_profiles on profiles for all using (my_role() = 'admin_owner');

create policy read_settings on settings for select using (auth.uid() is not null);
create policy write_settings on settings for update using (my_role() = 'admin_owner');

-- Catalogue is readable by every signed-in user; writable by staff with the permission.
create policy read_services on services for select using (auth.uid() is not null);
create policy write_services on services for all using (is_admin() and has_perm('manage_services_commission'));
create policy read_stages on stage_templates for select using (auth.uid() is not null);
create policy write_stages on stage_templates for all using (is_admin() and has_perm('manage_services_commission'));
create policy read_docreqs on document_requirements for select using (auth.uid() is not null);
create policy write_docreqs on document_requirements for all using (is_admin() and has_perm('manage_services_commission'));
create policy read_fields on info_fields for select using (auth.uid() is not null);
create policy write_fields on info_fields for all using (is_admin() and has_perm('manage_services_commission'));

create policy partner_own_rules on commission_rules for select using (partner_id = my_partner() or is_admin());
create policy admin_rules on commission_rules for all using (is_admin() and has_perm('manage_services_commission'));

-- Referrals: partners see only their own centre.
create policy partner_referrals on referrals for select using (partner_id = my_partner());
create policy partner_create_referral on referrals for insert
  with check (partner_id = my_partner() and has_perm('create_referral'));
create policy partner_edit_draft on referrals for update
  using (partner_id = my_partner() and status in ('draft','needs_action'))
  with check (partner_id = my_partner());
create policy admin_read_referrals on referrals for select using (is_admin() and has_perm('view_referrals'));
create policy admin_process_referrals on referrals for update using (is_admin() and has_perm('process_referrals'));

create policy rs_access on referral_services for all using (
  exists (select 1 from referrals r where r.id = referral_id and (r.partner_id = my_partner() or is_admin())));

-- Documents: partners until archive (90 days after completion); archived = admin only.
create policy partner_docs on referral_documents for select using (
  archived_at is null and has_perm('upload_documents') and exists (
    select 1 from referrals r where r.id = referral_id and r.partner_id = my_partner()
      and (r.completed_at is null or r.completed_at + make_interval(days => (select partner_doc_access_days from settings)) > now())));
create policy partner_upload_docs on referral_documents for insert with check (
  has_perm('upload_documents') and exists (
    select 1 from referrals r where r.id = referral_id and r.partner_id = my_partner()
      and (r.completed_at is null or r.completed_at + make_interval(days => (select partner_doc_access_days from settings)) > now())));
create policy admin_docs on referral_documents for all using (
  is_admin() and has_perm('view_documents') and (archived_at is null or my_role() = 'admin_owner'));

create policy docreq_access on document_requests for select using (
  is_admin() or exists (select 1 from referrals r where r.id = referral_id and r.partner_id = my_partner()));
create policy docreq_admin on document_requests for all using (is_admin() and has_perm('process_referrals'));

-- Partners see stage history but never internal notes (exposed via a view below).
create policy stage_admin on stage_history for all using (is_admin());
create view partner_stage_history with (security_invoker = true) as
  select sh.id, sh.referral_id, sh.stage_id, sh.status, sh.customer_visible_label, sh.created_at
  from stage_history sh join referrals r on r.id = sh.referral_id where r.partner_id = my_partner();

create policy msg_access on referral_messages for all using (
  is_admin() or exists (select 1 from referrals r where r.id = referral_id and r.partner_id = my_partner()));

-- Financials: owner always; sub-users only with view_earnings.
create policy partner_ledger on commission_ledger for select using (partner_id = my_partner() and has_perm('view_earnings'));
create policy admin_ledger on commission_ledger for all using (is_admin() and has_perm('handle_settlements'));
create policy partner_statements on weekly_statements for select using (partner_id = my_partner() and has_perm('view_earnings'));
create policy admin_statements on weekly_statements for all using (is_admin() and has_perm('handle_settlements'));
create policy partner_payments on settlement_payments for select using (partner_id = my_partner() and has_perm('view_earnings'));
create policy partner_submit_payment on settlement_payments for insert with check (partner_id = my_partner() and has_perm('view_earnings'));
create policy admin_payments on settlement_payments for all using (is_admin() and has_perm('handle_settlements'));
create policy partner_summaries on monthly_summaries for select using (partner_id = my_partner() and has_perm('view_analytics'));
create policy admin_summaries on monthly_summaries for select using (is_admin() and has_perm('view_analytics'));

create policy own_notifications on notifications for all using (user_id = auth.uid());
create policy read_announcements on announcements for select using (auth.uid() is not null and effective_from <= now());
create policy admin_announcements on announcements for all using (is_admin());
create policy own_views on announcement_views for all using (user_id = auth.uid() or is_admin());

-- Audit log: insert-only for everyone signed in, readable by owner admin.
create policy audit_insert on audit_log for insert with check (actor = auth.uid());
create policy audit_read on audit_log for select using (my_role() = 'admin_owner');

create policy aar_partner on archive_access_requests for select using (
  requested_by = auth.uid() or is_admin());
create policy aar_create on archive_access_requests for insert with check (
  requested_by = auth.uid() and exists (select 1 from referrals r where r.id = referral_id and r.partner_id = my_partner()));
create policy aar_admin on archive_access_requests for update using (my_role() = 'admin_owner');

-- Public customer tracking (screen 34): no login, masked data, by token only.
create or replace function public_tracking(p_token text)
returns table (ref_code text, customer_name_masked text, mobile_masked text, status referral_status,
               expected_completion date, centre_name text, centre_mobile text, timeline jsonb)
language sql stable security definer set search_path = public as $$
  select r.ref_code,
         regexp_replace(r.customer_name, '(\w)\w*', '\1••••', 'g'),
         '••••••' || right(regexp_replace(r.customer_mobile, '\D', '', 'g'), 4),
         r.status, r.expected_completion, p.centre_name, p.owner_mobile,
         coalesce((select jsonb_agg(jsonb_build_object('label', sh.customer_visible_label, 'at', sh.created_at) order by sh.created_at)
                   from stage_history sh where sh.referral_id = r.id and sh.customer_visible_label is not null), '[]')
  from referrals r join partners p on p.id = r.partner_id
  where r.tracking_token = p_token and r.status <> 'draft'
$$;
grant execute on function public_tracking(text) to anon;
