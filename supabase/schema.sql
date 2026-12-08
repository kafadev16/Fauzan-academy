-- =====================================================================
-- Fauzan Academy — database schema for Supabase (Postgres 15+)
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Creates tables, security rules (RLS), billing view, server functions,
-- triggers, storage buckets and starter data.
-- =====================================================================

-- ---------- helpers ----------
create or replace function public.fa_today() returns date language sql stable
as $$ select (now() at time zone 'Indian/Maldives')::date $$;

-- ---------- core tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','coach','parent','student')),
  full_name text not null default '',
  email text, phone text,
  lang text not null default 'en' check (lang in ('en','dv')),
  created_at timestamptz not null default now()
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, icon text default 'ball', active boolean not null default true,
  website_visible boolean not null default true,
  website_description text not null default '',
  website_age_range text not null default '',
  website_features text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.programs add column if not exists website_visible boolean not null default true;
alter table public.programs add column if not exists website_description text not null default '';
alter table public.programs add column if not exists website_age_range text not null default '';
alter table public.programs add column if not exists website_features text[] not null default '{}';

create table if not exists public.coaches (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  name text not null, phone text, email text, quals text[] not null default '{}',
  joined date not null default public.fa_today(),
  status text not null default 'Active' check (status in ('Active','Inactive')),
  created_at timestamptz not null default now()
);
alter table public.coaches add column if not exists photo_path text;

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id),
  name text not null, coach_id uuid references public.coaches(id),
  days int[] not null default '{}' check (days <@ array[0,1,2,3,4,5,6]),
  start_time time not null default '16:00', end_time time not null default '17:30',
  location text not null default '',
  fee numeric(10,2) not null default 0 check (fee >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  name text not null, phone text, email text,
  status text not null default 'Active' check (status in ('Active','Suspended')),
  created_at timestamptz not null default now()
);

create sequence if not exists public.student_code_seq;
-- zero-padded running numbers that keep growing past 999 / 9999 (lpad alone would cut them short and collide)
create or replace function public.fa_pad(n bigint, w int) returns text language sql immutable as $$ select lpad(n::text, greatest(w, length(n::text)), '0') $$;
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('STU-' || public.fa_pad(nextval('public.student_code_seq'), 3)),
  profile_id uuid unique references public.profiles(id) on delete set null,
  name text not null, dob date, gender text check (gender in ('M','F')),
  class_id uuid references public.classes(id),
  parent_id uuid references public.parents(id),
  discount numeric(5,2) not null default 0 check (discount between 0 and 100),
  joined date not null default public.fa_today(),
  status text not null default 'Active' check (status in ('Active','Suspended','Archived')),
  photo_path text, photo_consent boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  date date not null, start_time time not null, end_time time not null,
  location text not null default '',
  rate numeric(10,2) not null default 0,          -- fee snapshot: later fee changes never alter past charges
  coach_id uuid references public.coaches(id),
  status text not null default 'Scheduled' check (status in ('Scheduled','Completed','Cancelled')),
  submitted boolean not null default false, submitted_at timestamptz,
  note text,
  created_at timestamptz not null default now(),
  unique (class_id, date, start_time)
);
create index if not exists sessions_date_idx on public.sessions(date);
create index if not exists sessions_class_date_idx on public.sessions(class_id, date);

create table if not exists public.attendance (
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status char(1) not null check (status in ('P','A','L','E')),
  marked_by uuid, marked_at timestamptz not null default now(),
  primary key (session_id, student_id)         -- one record per student per session: no duplicate charges
);
create index if not exists attendance_student_idx on public.attendance(student_id);

create table if not exists public.coach_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.sessions(id) on delete cascade,
  coach_id uuid not null references public.coaches(id),
  status text not null default 'Present' check (status in ('Present','Late','Absent')),
  hours numeric(5,2) not null default 0,
  approved boolean not null default false, approved_by uuid,
  created_at timestamptz not null default now()
);

create sequence if not exists public.receipt_seq;
alter table public.students alter column code set default ('STU-' || public.fa_pad(nextval('public.student_code_seq'), 3));
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id),
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  amount numeric(10,2) not null check (amount > 0),
  method text not null default 'Bank transfer',
  reference text, proof_path text,
  status text not null default 'Pending' check (status in ('Pending','Verified','Rejected')),
  receipt_no text unique,
  created_at timestamptz not null default now(),
  verified_at timestamptz, verified_by uuid
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('Income','Expense')),
  date date not null default public.fa_today(),
  amount numeric(12,2) not null check (amount > 0),
  category text not null, description text, method text, reference text, receipt_path text,
  payment_id uuid references public.payments(id),
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create index if not exists transactions_date_idx on public.transactions(date);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  student_name text not null, dob date, gender text, program text,
  parent_name text not null, phone text not null, email text, notes text,
  photo_consent boolean not null default false,
  status text not null default 'Pending' check (status in ('Pending','Approved','Rejected')),
  student_id uuid references public.students(id),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient uuid not null references public.profiles(id) on delete cascade,
  text text not null, kind text not null default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_idx on public.notifications(recipient, created_at desc);

create table if not exists public.notification_prefs (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  push boolean not null default true, email boolean not null default false
);
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique, keys jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  audience text not null, audience_label text, message text not null, recipients int not null default 0,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), actor uuid, actor_name text, action text not null
);
create index if not exists audit_log_at_idx on public.audit_log(at desc);

create table if not exists public.invoices_sent (month text primary key, sent_at timestamptz not null default now());

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  late_charge boolean not null default true,
  reg_fee numeric(10,2) not null default 0,
  academy jsonb not null default '{}',
  website jsonb not null default '{}'
);

-- SMS text messages: every message waits in this queue; the 'sms-send' server function delivers it.
alter table public.settings add column if not exists sms jsonb not null default '{}';
alter table public.notification_prefs add column if not exists sms boolean not null default true;
create table if not exists public.sms_queue (
  id uuid primary key default gen_random_uuid(),
  phone text not null, parent_id uuid references public.parents(id) on delete set null,
  event text not null, body text not null,
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','skipped')),
  attempts int not null default 0, provider_ref text, error text, dedupe_key text unique,
  send_after timestamptz not null default now(), created_at timestamptz not null default now(), sent_at timestamptz
);
create index if not exists sms_queue_pending on public.sms_queue(status, send_after);

create table if not exists public.site_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('event','post','achievement','sponsor','gallery','history','coach','value')),
  title text not null, body text, date date, category text, image_path text,
  sort int not null default 0, published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.site_items drop constraint if exists site_items_kind_check;
alter table public.site_items add constraint site_items_kind_check
  check (kind in ('event','post','achievement','sponsor','gallery','history','coach','value'));
alter table public.site_items add column if not exists coach_id uuid references public.coaches(id) on delete set null;

-- Facebook page photo sync (filled by the fb-sync server function)
alter table public.site_items add column if not exists fb_id text;
create unique index if not exists site_items_fb_id on public.site_items (fb_id) where fb_id is not null;
alter table public.settings add column if not exists fb jsonb not null default '{"enabled": false, "album": "", "approve": true}';
create table if not exists public.fb_ignored (fb_id text primary key, at timestamptz not null default now());  -- deleted photos are never imported again

-- How a class is charged: 'monthly' = a fixed monthly fee (sessions the academy cancels, and absences the admin
-- decides not to charge, come off by their share of the month); 'session' = a fee for each session attended.
alter table public.classes add column if not exists billing text not null default 'session';
alter table public.classes alter column billing set default 'monthly';
do $$ begin alter table public.classes add constraint classes_billing_chk check (billing in ('monthly','session')); exception when duplicate_object then null; end $$;
-- Absences: the reason (picked from a fixed list) and the admin's decision whether the absence is charged
alter table public.attendance add column if not exists reason text, add column if not exists note text,
  add column if not exists decision text, add column if not exists reviewed_by uuid, add column if not exists reviewed_at timestamptz;
do $$ begin alter table public.attendance add constraint attendance_decision_chk check (decision in ('charge','waive')); exception when duplicate_object then null; end $$;
-- A parent can tell the academy in advance that a child will miss a session
create table if not exists public.absence_notices (
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  reason text not null, note text, created_by uuid, created_at timestamptz not null default now(),
  primary key (session_id, student_id));
create or replace function public.fa_reason(r text) returns text language sql immutable as $$
  select case when r in ('Sick','Injury','Family matter','Travel','School / exams','Transport','Weather','No reason given','Other') then r end $$;

-- lookup indexes for the common screens
create index if not exists students_class_idx on public.students(class_id);
create index if not exists students_parent_idx on public.students(parent_id);
create index if not exists classes_coach_idx on public.classes(coach_id);
create index if not exists coach_attendance_coach_idx on public.coach_attendance(coach_id);
create index if not exists payments_parent_idx on public.payments(parent_id, status);
create index if not exists payments_created_idx on public.payments(created_at desc);

-- ---------- who am I ----------
create or replace function public.my_role() returns text language sql stable security definer set search_path = public
as $$ select role from profiles where id = auth.uid() $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public
         as $$ select coalesce((select role = 'admin' from profiles where id = auth.uid()), false) $$;
create or replace function public.my_coach_id() returns uuid language sql stable security definer set search_path = public
as $$ select id from coaches where profile_id = auth.uid() $$;
create or replace function public.my_parent_id() returns uuid language sql stable security definer set search_path = public
as $$ select id from parents where profile_id = auth.uid() $$;
create or replace function public.my_student_id() returns uuid language sql stable security definer set search_path = public
as $$ select id from students where profile_id = auth.uid() $$;
-- What a signed-in person may see, worked out once per request (not once per row), so pages stay fast as the academy grows.
create or replace function public.visible_student_ids() returns uuid[] language sql stable security definer set search_path = public
as $$ select coalesce(array_agg(s.id), '{}') from students s
      where s.profile_id = auth.uid() or s.parent_id = public.my_parent_id()
         or s.class_id in (select c.id from classes c where c.coach_id = public.my_coach_id()) $$;
create or replace function public.visible_class_ids() returns uuid[] language sql stable security definer set search_path = public
as $$ select coalesce(array_agg(distinct x), '{}') from (
        select k.id x from classes k where k.coach_id = public.my_coach_id()
        union select s.class_id from students s where s.class_id is not null and (s.profile_id = auth.uid() or s.parent_id = public.my_parent_id())) z $$;
create or replace function public.visible_coach_ids() returns uuid[] language sql stable security definer set search_path = public
as $$ select coalesce(array_agg(distinct x), '{}') from (
        select public.my_coach_id() x
        union select k.coach_id from classes k where k.coach_id is not null and k.id = any(public.visible_class_ids())) z where x is not null $$;

create or replace function public.can_see_student(p uuid) returns boolean language sql stable security definer set search_path = public
as $$ select public.is_admin() or p = any(public.visible_student_ids()) $$;
create or replace function public.can_see_class(c uuid) returns boolean language sql stable security definer set search_path = public
as $$ select public.is_admin() or c = any(public.visible_class_ids()) $$;
create or replace function public.can_see_coach(c uuid) returns boolean language sql stable security definer set search_path = public
as $$ select public.is_admin() or c = any(public.visible_coach_ids()) $$;

-- Who may open a profile photo. Student photos: "<student id>/file"; coach photos: "coaches/<coach id>/file".
create or replace function public.photo_visible(p text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare parts text[] := string_to_array(p, '/');
begin
  if parts[1] = 'coaches' then return parts[2] ~ '^[0-9a-f-]{36}$' and can_see_coach(parts[2]::uuid); end if;
  return parts[1] ~ '^[0-9a-f-]{36}$' and can_see_student(parts[1]::uuid);
exception when others then return false;
end $$;
create or replace function public.public_coach_photo_visible(p text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from coaches c join site_items si on si.coach_id = c.id
    where si.kind = 'coach' and si.published and si.image_path is null and c.photo_path = p
  )
$$;
-- A coach sets their own profile photo (after uploading it to their own folder).
create or replace function public.set_my_photo(p_path text) returns void language plpgsql security definer set search_path = public as $$
begin
  if my_coach_id() is null then raise exception 'Only coaches can change their own photo here'; end if;
  if p_path is null or p_path not like 'coaches/' || my_coach_id()::text || '/%' or length(p_path) > 200 then raise exception 'Invalid photo'; end if;
  update coaches set photo_path = p_path where id = my_coach_id();
end $$;

-- Coaches may set the profile photo of children in their own classes (admins: any child).
create or replace function public.coach_teaches(p text) returns boolean language sql stable security definer set search_path = public as $$
  select p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and exists (
    select 1 from students s join classes c on c.id = s.class_id
    where s.id = p::uuid and s.status <> 'Archived' and c.coach_id = public.my_coach_id() and public.my_coach_id() is not null) $$;

create or replace function public.set_student_photo(p_student uuid, p_path text) returns void language plpgsql security definer set search_path = public as $$
declare st students;
begin
  select * into st from students where id = p_student;
  if not found or not (is_admin() or coach_teaches(p_student::text)) then raise exception 'You can only change photos of children in your classes'; end if;
  if p_path is null or p_path !~ ('^' || p_student::text || '/photo-[0-9]{10,16}\.jpg$') then raise exception 'Invalid photo'; end if;
  update students set photo_path = p_path where id = p_student;
  if not is_admin() and st.parent_id is not null then
    perform notify_profile(pa.profile_id, 'A coach added a new profile photo for ' || st.name || '. It is visible only to the academy and your family.', 'info') from parents pa where pa.id = st.parent_id and pa.profile_id is not null;
  end if;
  perform log_audit('Changed profile photo of ' || st.name);
end $$;

-- ---------- notifications & audit helpers (internal) ----------
create or replace function public.notify_profile(p uuid, t text, k text default 'info') returns void language sql security definer set search_path = public
as $$ insert into notifications(recipient, text, kind) select p, t, k where p is not null $$;
create or replace function public.notify_admins(t text, k text default 'info') returns void language sql security definer set search_path = public
as $$ insert into notifications(recipient, text, kind) select id, t, k from profiles where role = 'admin' $$;
create or replace function public.notify_family(p_student uuid, t_parent text, t_student text, k text default 'info') returns void language plpgsql security definer set search_path = public
as $$ declare s record; begin
  select st.profile_id sp, pa.profile_id pp into s from students st left join parents pa on pa.id = st.parent_id where st.id = p_student;
  perform notify_profile(s.pp, t_parent, k);
  if t_student is not null then perform notify_profile(s.sp, t_student, k); end if;
end $$;
create or replace function public.log_audit(a text) returns void language sql security definer set search_path = public
as $$ insert into audit_log(actor, actor_name, action) values (auth.uid(), coalesce((select full_name from profiles where id = auth.uid()), 'System'), a) $$;
revoke execute on function public.notify_profile(uuid,text,text), public.notify_admins(text,text), public.notify_family(uuid,text,text,text), public.log_audit(text) from public, anon, authenticated;

-- generic audit trigger for admin-edited tables
create or replace function public.trg_audit() returns trigger language plpgsql security definer set search_path = public
as $$ declare r jsonb := to_jsonb(coalesce(new, old)); label text;
begin
  label := coalesce(r->>'name', r->>'title', r->>'category', r->>'description', '');
  perform log_audit(initcap(lower(tg_op)) || ' ' || replace(tg_table_name, '_', ' ') || case when label <> '' then ' — ' || label else '' end);
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['students','parents','coaches','programs','classes','transactions','settings','site_items'] loop
    execute format('drop trigger if exists audit_%1$s on public.%1$s; create trigger audit_%1$s after insert or update or delete on public.%1$s for each row execute function public.trg_audit()', t);
  end loop; end $$;

-- ---------- billing ----------
-- One row per attendance record with its charge. security_invoker: each user only sees rows RLS allows.
-- Monthly-fee classes: each session of the month carries an equal share of that month's fee.
-- A child pays the share of every session they were on the register for, except sessions the academy cancelled and
-- absences the admin decided not to charge. Sessions not marked yet (the rest of this month) count for children
-- enrolled now, so the full fee shows from the 1st. Joining or leaving mid-month is charged by the sessions enrolled.
create or replace view public.v_monthly_fees with (security_invoker = true) as
with ses as (
  select se.id, se.class_id, to_char(se.date, 'YYYY-MM') as month, se.date, se.rate, se.status, se.submitted,
         count(*) over (partition by se.class_id, to_char(se.date, 'YYYY-MM')) as n_month
  from sessions se join classes k on k.id = se.class_id
  where k.billing = 'monthly' and se.date < (date_trunc('month', fa_today()) + interval '1 month')::date
), lines as (
  select a.student_id, s.class_id, s.month, s.rate, s.rate / s.n_month as share
    from ses s join attendance a on a.session_id = s.id
   where s.status <> 'Cancelled' and not (a.status in ('A','E') and coalesce(a.decision, '') = 'waive')
  union all
  select st.id, s.class_id, s.month, s.rate, s.rate / s.n_month
    from ses s join students st on st.class_id = s.class_id and st.status = 'Active' and st.joined <= s.date
   where s.status <> 'Cancelled' and not s.submitted
     and not exists (select 1 from attendance a where a.session_id = s.id and a.student_id = st.id)
)
select student_id, class_id, month, max(rate) as fee, round(sum(share), 2) as gross from lines group by student_id, class_id, month;

create or replace view public.v_charges with (security_invoker = true) as
select a.session_id, a.student_id, st.parent_id, se.class_id, se.date, to_char(se.date, 'YYYY-MM') as month, a.status, se.rate,
       g.gross, round(g.gross * st.discount / 100, 2) as discount, g.gross - round(g.gross * st.discount / 100, 2) as net
from attendance a
join sessions se on se.id = a.session_id
join classes k on k.id = se.class_id and k.billing = 'session'
join students st on st.id = a.student_id
cross join lateral (select case when se.status <> 'Cancelled' and (a.status = 'P' or (a.status = 'L' and (select late_charge from settings where id = 1)))
                               then se.rate else 0 end as gross) g
union all
select null::uuid, m.student_id, st.parent_id, m.class_id, (m.month || '-01')::date, m.month, 'M'::char(1), m.fee::numeric(10,2),
       m.gross, round(m.gross * st.discount / 100, 2), m.gross - round(m.gross * st.discount / 100, 2)
from v_monthly_fees m join students st on st.id = m.student_id;

create or replace view public.v_family_balance with (security_invoker = true) as
with ch as (select parent_id, sum(net) as charged from v_charges group by parent_id),
     pd as (select parent_id, sum(amount) as paid from payments where status = 'Verified' group by parent_id)
select p.id as parent_id, coalesce(ch.charged, 0) as charged, coalesce(pd.paid, 0) as paid,
       greatest(0, coalesce(ch.charged, 0) - coalesce(pd.paid, 0)) as outstanding
from parents p left join ch on ch.parent_id = p.id left join pd on pd.parent_id = p.id;

-- charges billed per month (for reports), added up in the database instead of in the browser
create or replace view public.v_month_billed with (security_invoker = true) as
select month, sum(net) as billed from v_charges group by month;

-- ---------- SMS ----------
-- Phone numbers to international format. 7-digit Maldives numbers get +960.
create or replace function public.fa_phone(p text) returns text language sql immutable as $$
  select case
    when d is null or length(d) < 7 then null
    when length(d) = 7 then '+960' || d
    else '+' || d end
  from (select nullif(regexp_replace(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '^00', ''), '') as d) x
$$;

-- Put one SMS in the queue, applying the academy's rules: SMS switched on, this event switched on,
-- parent hasn't opted out, no duplicates, monthly cap, and no messages during quiet hours (they wait until morning).
create or replace function public.queue_sms(p_phone text, p_event text, p_body text, p_parent uuid default null, p_key text default null) returns void
language plpgsql security definer set search_path = public as $$
declare cfg jsonb := coalesce((select sms from settings where id = 1), '{}'); ph text := fa_phone(p_phone);
        t time := (now() at time zone 'Indian/Maldives')::time; qs time; qe time; later timestamptz := now(); body text;
begin
  if not coalesce((cfg->>'enabled')::boolean, false) then return; end if;
  if p_event <> 'test' and not coalesce((cfg->'events'->>p_event)::boolean, true) then return; end if;
  if ph is null then return; end if;
  if p_parent is not null and exists (select 1 from parents pa join notification_prefs np on np.profile_id = pa.profile_id where pa.id = p_parent and np.sms = false) then return; end if;
  if p_key is not null and exists (select 1 from sms_queue where dedupe_key = p_key) then return; end if;
  body := left(trim(p_body) || coalesce(' ' || nullif(trim(cfg->>'footer'), ''), ''), 306);
  if (select count(*) from sms_queue where status <> 'skipped' and created_at >= date_trunc('month', now() at time zone 'Indian/Maldives') at time zone 'Indian/Maldives')
       >= coalesce(nullif(cfg->>'monthly_limit', '')::int, 1000) then
    insert into sms_queue(phone, parent_id, event, body, status, error, dedupe_key) values (ph, p_parent, p_event, body, 'skipped', 'Monthly SMS limit reached', p_key);
    return;
  end if;
  qs := coalesce(nullif(cfg->>'quiet_start', ''), '21:00')::time; qe := coalesce(nullif(cfg->>'quiet_end', ''), '08:00')::time;
  if p_event <> 'test' and ((qs > qe and (t >= qs or t < qe)) or (qs < qe and t >= qs and t < qe)) then
    later := ((now() at time zone 'Indian/Maldives')::date + case when t >= qe then 1 else 0 end + qe) at time zone 'Indian/Maldives';
  end if;
  insert into sms_queue(phone, parent_id, event, body, dedupe_key, send_after) values (ph, p_parent, p_event, body, p_key, later);
end $$;

create or replace function public.queue_parent_sms(p_parent uuid, p_event text, p_body text, p_key text default null) returns void
language sql security definer set search_path = public
as $$ select public.queue_sms((select phone from parents where id = p_parent and status = 'Active'), p_event, p_body, p_parent, p_key) $$;

-- one SMS per family for everything in a class (two children in the class = one message)
create or replace function public.sms_class_parents(p_class uuid, p_event text, p_body text, p_key text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select distinct parent_id from students where class_id = p_class and status = 'Active' and parent_id is not null loop
    perform queue_parent_sms(r.parent_id, p_event, p_body, case when p_key is null then null else p_key || ':' || r.parent_id end);
  end loop;
end $$;

create or replace function public.fa_days(d int[]) returns text language sql immutable
as $$ select array_to_string(array(select (array['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])[x + 1] from unnest(d) x order by x), '/') $$;

-- Fee reminders to every family with a balance due. p_kind: 'start' / 'end' (automatic) or 'manual'.
create or replace function public.send_fee_reminders(p_kind text default 'manual') returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; m text := to_char(fa_today(), 'YYYY-MM'); mon text := to_char(fa_today(), 'FMMonth'); amt text;
begin
  if auth.uid() is not null and not is_admin() then raise exception 'Only administrators can send fee reminders'; end if;
  for r in select b.parent_id, b.outstanding, p.profile_id from v_family_balance b join parents p on p.id = b.parent_id where b.outstanding > 0 and p.status = 'Active' loop
    amt := 'MVR ' || to_char(r.outstanding, 'FM999,999,990.00');
    perform notify_profile(r.profile_id, case when p_kind = 'end' then 'Reminder: ' || amt || ' is still due. Please pay before the end of ' || mon || '.' else 'Fee reminder: your balance is ' || amt || '. Please pay by bank transfer and upload the slip.' end, 'bill');
    perform queue_parent_sms(r.parent_id, 'fee_reminder',
      case when p_kind = 'end' then 'Fauzan Academy: Reminder, ' || amt || ' is still due. Please pay before the end of ' || mon || ' and upload the slip in the app.'
           else 'Fauzan Academy: Your training fee balance is ' || amt || '. Please pay by bank transfer and upload the slip in the app.' end,
      'fee:' || p_kind || ':' || case when p_kind = 'manual' then fa_today()::text else m end || ':' || r.parent_id);
    n := n + 1;
  end loop;
  perform log_audit('Sent fee reminders (' || p_kind || ') to ' || n || ' families');
  return n;
end $$;

-- Run once a day (see README): sends the start / end of month fee reminders on the days set in Settings.
create or replace function public.daily_jobs() returns text
language plpgsql security definer set search_path = public as $$
declare cfg jsonb := coalesce((select sms from settings where id = 1), '{}'); d int := extract(day from fa_today());
        last int := extract(day from (date_trunc('month', fa_today()) + interval '1 month - 1 day')); out text := '';
begin
  if auth.uid() is not null and not is_admin() then raise exception 'Not allowed'; end if;
  if coalesce((cfg->>'reminder_start_day')::int, 1) = d then out := out || 'start reminders: ' || send_fee_reminders('start') || '; '; end if;
  if last - coalesce((cfg->>'reminder_days_before_end')::int, 3) = d then out := out || 'end reminders: ' || send_fee_reminders('end') || '; '; end if;
  if extract(dow from fa_today()) = 1 then out := out || 'sessions: ' || extend_schedules(8) || '; '; end if;
  -- housekeeping, so the database stays small and fast for years (money and attendance records are never removed)
  delete from registration_attempts where at < now() - interval '7 days';
  delete from notifications where (read and created_at < now() - interval '180 days') or created_at < now() - interval '400 days';
  delete from sms_queue where created_at < now() - interval '400 days';
  delete from audit_log where at < now() - interval '3 years';
  return out || 'housekeeping done';
end $$;

-- Used only by the 'sms-send' server function: take a batch to send, then report each result.
create or replace function public.claim_sms(p_limit int default 50) returns setof public.sms_queue
language plpgsql security definer set search_path = public as $$
begin
  update sms_queue set status = 'queued' where status = 'sending' and sent_at is null and created_at < now() - interval '15 minutes' and attempts < 3;
  return query update sms_queue q set status = 'sending', attempts = q.attempts + 1
    where q.id in (select id from sms_queue where status = 'queued' and send_after <= now() order by created_at limit p_limit for update skip locked)
    returning q.*;
end $$;
create or replace function public.finish_sms(p_id uuid, p_ok boolean, p_ref text default null, p_error text default null) returns void
language sql security definer set search_path = public as $$
  update sms_queue set
    status = case when p_ok then 'sent' when attempts >= 3 then 'failed' else 'queued' end,
    provider_ref = coalesce(p_ref, provider_ref), error = case when p_ok then null else left(p_error, 300) end,
    sent_at = case when p_ok then now() end,
    send_after = case when p_ok then send_after else now() + interval '5 minutes' end
  where id = p_id
$$;

-- admin tools
create or replace function public.retry_sms(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin if not is_admin() then raise exception 'Not allowed'; end if;
  update sms_queue set status = 'queued', attempts = 0, error = null, send_after = now() where id = p_id and status in ('failed','skipped'); end $$;
create or replace function public.test_sms(p_phone text) returns text language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if not coalesce((select (sms->>'enabled')::boolean from settings where id = 1), false) then raise exception 'Switch SMS on and save first'; end if;
  if fa_phone(p_phone) is null then raise exception 'Enter a valid phone number'; end if;
  perform queue_sms(p_phone, 'test', 'Fauzan Academy: this is a test message. SMS is working.');
  return fa_phone(p_phone);
end $$;

-- SMS settings: only administrators can read or change them (they hold the office phone numbers).
-- Saved through this function so a typo can never break the messages that depend on them.
create or replace function public.get_sms_settings() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin if not is_admin() then raise exception 'Not allowed'; end if; return coalesce((select sms from settings where id = 1), '{}'); end $$;

create or replace function public.save_sms_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare ev text; evs jsonb := '{}'; phones text; clean jsonb; t1 text; t2 text;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  foreach ev in array array['fee_reminder','cancel','schedule','absent','approved','slip_rejected','announcement','new_registration'] loop
    evs := evs || jsonb_build_object(ev, coalesce((p->'events'->>ev)::boolean, true));
  end loop;
  select string_agg(fa_phone(trim(x)), ',') into phones from unnest(string_to_array(coalesce(p->>'admin_phones', ''), ',')) x where fa_phone(trim(x)) is not null;
  t1 := coalesce((regexp_match(p->>'quiet_start', '^(([01][0-9]|2[0-3]):[0-5][0-9])$'))[1], '21:00');
  t2 := coalesce((regexp_match(p->>'quiet_end', '^(([01][0-9]|2[0-3]):[0-5][0-9])$'))[1], '08:00');
  clean := jsonb_build_object(
    'enabled', coalesce((p->>'enabled')::boolean, false), 'events', evs,
    'reminder_start_day', least(28, greatest(1, coalesce(nullif(regexp_replace(coalesce(p->>'reminder_start_day',''), '\D', '', 'g'), '')::int, 1))),
    'reminder_days_before_end', least(20, greatest(0, coalesce(nullif(regexp_replace(coalesce(p->>'reminder_days_before_end',''), '\D', '', 'g'), '')::int, 3))),
    'admin_phones', coalesce(phones, ''), 'quiet_start', t1, 'quiet_end', t2,
    'monthly_limit', least(100000, greatest(0, coalesce(nullif(regexp_replace(coalesce(p->>'monthly_limit',''), '\D', '', 'g'), '')::int, 1000))),
    'footer', left(trim(coalesce(p->>'footer', '')), 40),
    'cost', greatest(0, coalesce(nullif(regexp_replace(coalesce(p->>'cost',''), '[^0-9.]', '', 'g'), '')::numeric, 0)));
  update settings set sms = clean where id = 1;
  perform log_audit('Updated SMS settings' || case when (clean->>'enabled')::boolean then ' (SMS on)' else ' (SMS off)' end);
  return clean;
end $$;

-- Facebook sync settings (administrators only; the page token itself is a server secret, never stored here)
create or replace function public.get_fb_settings() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin if not is_admin() then raise exception 'Not allowed'; end if; return coalesce((select fb from settings where id = 1), '{}'); end $$;

create or replace function public.save_fb_settings(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare cur jsonb; clean jsonb;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  select coalesce(fb, '{}') into cur from settings where id = 1;
  clean := cur || jsonb_build_object(
    'enabled', coalesce((p->>'enabled')::boolean, false),
    'album', coalesce(substring(p->>'album' from '^[0-9]{1,30}$'), ''),
    'album_name', left(coalesce(p->>'album_name', ''), 80),
    'approve', coalesce((p->>'approve')::boolean, true));
  update settings set fb = clean where id = 1;
  perform log_audit('Updated Facebook photo sync' || case when (clean->>'enabled')::boolean then ' (on)' else ' (off)' end);
  return clean;
end $$;

create or replace function public.trg_site_item_deleted() returns trigger language plpgsql security definer set search_path = public as $$
begin if old.fb_id is not null then insert into fb_ignored (fb_id) values (old.fb_id) on conflict do nothing; end if; return old; end $$;
drop trigger if exists site_item_deleted on public.site_items;
create trigger site_item_deleted after delete on public.site_items for each row execute function public.trg_site_item_deleted();

-- Public website settings: saved only through this function, which cleans every value.
-- Links must point to the named services over https, colours must be real colours, and text is length-limited,
-- so nothing saved here can break the website or send visitors somewhere unexpected.
create or replace function public.fa_url(p text, p_hosts text) returns text language sql immutable as $$
  select case when p ~* ('^https://([a-z0-9-]+\.)*(' || p_hosts || ')(/[^\s"<>`]*)?$') and length(p) <= 300 then p else '' end
$$;

create or replace function public.clean_website(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare secs text[] := array['about','programs','events','history','achievements','coaches','feed','gallery'];
        allsecs text[] := array['sponsors','stats','about','programs','events','history','achievements','coaches','feed','gallery','contact'];
        k text; shown jsonb := '{}'; ord text[] := '{}';
        t text := lower(coalesce(p->>'theme', ''));
begin
  foreach k in array allsecs loop shown := shown || jsonb_build_object(k, coalesce((p->'sections'->>k)::boolean, true)); end loop;
  select coalesce(array_agg(x order by n), '{}') into ord from (select distinct on (x) x, n from jsonb_array_elements_text(case when jsonb_typeof(p->'order') = 'array' then p->'order' else '[]' end) with ordinality a(x, n) where x = any(secs) order by x, n) z;
  foreach k in array secs loop if not k = any(ord) then ord := ord || k; end if; end loop;
  return jsonb_build_object(
    'slogan', left(trim(coalesce(p->>'slogan', 'Let''s bring the best in you')), 80),
    'mission', left(trim(coalesce(p->>'mission', 'Expert coaching, a safe place to grow and a clear path to competitive success.')), 400),
    'banner', left(trim(coalesce(p->>'banner', '')), 90),
    'banner_until', case when coalesce(p->>'banner_until', '') ~ '^\d{4}-\d{2}-\d{2}$' then p->>'banner_until' else null end,
    'enrollment', coalesce((p->>'enrollment')::boolean, true),
    'title1', left(trim(coalesce(p->>'title1', 'Fauzan')), 24), 'title2', left(trim(coalesce(p->>'title2', 'Academy')), 24),
    'cta', left(trim(coalesce(p->>'cta', 'Enroll now')), 24), 'cta2', left(trim(coalesce(p->>'cta2', 'View programs')), 24),
    'values', left(trim(coalesce(p->>'values', 'Discipline · Teamwork · Confidence · Fitness · Excellence')), 120),
    'copy', jsonb_build_object(
      'sponsors_title', left(trim(coalesce(p->'copy'->>'sponsors_title', 'Our sponsors')), 80),
      'sponsors_intro', left(trim(coalesce(p->'copy'->>'sponsors_intro', 'Partners who make our programs possible. Interested in sponsoring? Get in touch.')), 300),
      'about_title', left(trim(coalesce(p->'copy'->>'about_title', 'About us')), 80),
      'about_body', left(trim(coalesce(p->'copy'->>'about_body', 'Fauzan Academy is a community sports academy for boys and girls. We combine structured skill training, fitness and character education so every student grows stronger and more confident.')), 700),
      'about_note', left(trim(coalesce(p->'copy'->>'about_note', 'Training groups are organized by age and level, with progress updates for every student.')), 400),
      'vision_title', left(trim(coalesce(p->'copy'->>'vision_title', 'Our vision')), 80),
      'vision_body', left(trim(coalesce(p->'copy'->>'vision_body', 'To be a trusted home for young athletes, known for discipline, sportsmanship and champions who give back.')), 400),
      'founded_year', left(trim(coalesce(p->'copy'->>'founded_year', '')), 4),
      'programs_title', left(trim(coalesce(p->'copy'->>'programs_title', 'Programs')), 80),
      'programs_intro', left(trim(coalesce(p->'copy'->>'programs_intro', 'Explore our sports programs and training schedules.')), 300),
      'events_title', left(trim(coalesce(p->'copy'->>'events_title', 'Upcoming events')), 80),
      'events_intro', left(trim(coalesce(p->'copy'->>'events_intro', 'Competitions, camps and special days on the academy calendar.')), 300),
      'history_title', left(trim(coalesce(p->'copy'->>'history_title', 'Our history')), 80),
      'history_intro', left(trim(coalesce(p->'copy'->>'history_intro', 'The milestones that shaped our academy.')), 300),
      'achievements_title', left(trim(coalesce(p->'copy'->>'achievements_title', 'Achievements')), 80),
      'achievements_intro', left(trim(coalesce(p->'copy'->>'achievements_intro', 'Trophies, medals and the students who earned them.')), 300),
      'coaches_title', left(trim(coalesce(p->'copy'->>'coaches_title', 'Our coaches')), 80),
      'coaches_intro', left(trim(coalesce(p->'copy'->>'coaches_intro', 'Meet the coaches who guide our athletes.')), 300),
      'feed_title', left(trim(coalesce(p->'copy'->>'feed_title', 'Live feed')), 80),
      'feed_intro', left(trim(coalesce(p->'copy'->>'feed_intro', 'News, announcements and training updates from the academy.')), 300),
      'gallery_title', left(trim(coalesce(p->'copy'->>'gallery_title', 'Gallery')), 80),
      'gallery_intro', left(trim(coalesce(p->'copy'->>'gallery_intro', 'Moments from training, matches and camps.')), 300),
      'contact_title', left(trim(coalesce(p->'copy'->>'contact_title', 'Contact us')), 80),
      'contact_intro', left(trim(coalesce(p->'copy'->>'contact_intro', 'Questions about programs, fees or trials? Reach out to the academy.')), 300),
      'register_title', left(trim(coalesce(p->'copy'->>'register_title', 'Student registration')), 80),
      'register_intro', left(trim(coalesce(p->'copy'->>'register_intro', 'Apply online in a few minutes. Our team reviews every application and contacts the parent or guardian.')), 400),
      'register_step1', left(trim(coalesce(p->'copy'->>'register_step1', 'Fill in the student and parent details.')), 200),
      'register_step2', left(trim(coalesce(p->'copy'->>'register_step2', 'We call you within 3 working days to book a free trial session.')), 200),
      'register_step3', left(trim(coalesce(p->'copy'->>'register_step3', 'After the trial, complete fees and receive your training kit.')), 200),
      'registration_closed_title', left(trim(coalesce(p->'copy'->>'registration_closed_title', 'Registration is closed right now')), 80),
      'registration_closed_intro', left(trim(coalesce(p->'copy'->>'registration_closed_intro', 'Please contact the academy to join the waiting list.')), 300),
      'enrollment_notice', left(trim(coalesce(p->'copy'->>'enrollment_notice', 'Enrollment open for the new season')), 100)),
    'medals', jsonb_build_object(
      'trophies', greatest(0, coalesce(nullif(left(regexp_replace(coalesce(p->'medals'->>'trophies', ''), '\D', '', 'g'), 4), '')::int, 0)),
      'gold', greatest(0, coalesce(nullif(left(regexp_replace(coalesce(p->'medals'->>'gold', ''), '\D', '', 'g'), 4), '')::int, 0)),
      'silver', greatest(0, coalesce(nullif(left(regexp_replace(coalesce(p->'medals'->>'silver', ''), '\D', '', 'g'), 4), '')::int, 0)),
      'bronze', greatest(0, coalesce(nullif(left(regexp_replace(coalesce(p->'medals'->>'bronze', ''), '\D', '', 'g'), 4), '')::int, 0))),
    'theme', case when t ~ '^#[0-9a-f]{6}$' then t else '#a10c2f' end,
    'sections', shown, 'order', to_jsonb(ord),
    'show_intro', coalesce((p->>'show_intro')::boolean, true),
    'gallery_speed', least(15, greatest(3, coalesce(nullif(regexp_replace(coalesce(p->>'gallery_speed', ''), '\D', '', 'g'), '')::int, 6))),
    'gallery_autoplay', coalesce((p->>'gallery_autoplay')::boolean, true),
    'hours', left(trim(coalesce(p->>'hours', '')), 120),
    'footer', left(trim(coalesce(p->>'footer', '')), 200),
    'map', fa_url(trim(coalesce(p->>'map', '')), 'google\.(com|com\.[a-z]{2}|[a-z]{2})/maps|maps\.google\.(com|[a-z]{2})|maps\.app\.goo\.gl|goo\.gl/maps'),
    'social', jsonb_build_object(
      'facebook', fa_url(trim(coalesce(p->'social'->>'facebook', '')), 'facebook\.com|fb\.com'),
      'instagram', fa_url(trim(coalesce(p->'social'->>'instagram', '')), 'instagram\.com'),
      'tiktok', fa_url(trim(coalesce(p->'social'->>'tiktok', '')), 'tiktok\.com'),
      'youtube', fa_url(trim(coalesce(p->'social'->>'youtube', '')), 'youtube\.com|youtu\.be'),
      'x', fa_url(trim(coalesce(p->'social'->>'x', '')), 'x\.com|twitter\.com')));
end $$;

create or replace function public.save_website(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare clean jsonb;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  clean := clean_website(p);
  update settings set website = clean where id = 1;
  perform log_audit('Updated public website settings');
  return clean;
end $$;

-- ---------- removing people ----------
-- Parents and coaches can be archived too (students already can).
do $$ begin
  alter table public.parents drop constraint if exists parents_status_check;
  alter table public.parents add constraint parents_status_check check (status in ('Active','Suspended','Archived'));
  alter table public.coaches drop constraint if exists coaches_status_check;
  alter table public.coaches add constraint coaches_status_check check (status in ('Active','Inactive','Archived'));
end $$;

-- Close an app login right away (never an administrator's).
create or replace function public.fa_close_login(p_profile uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_profile is null then return; end if;
  if exists (select 1 from profiles where id = p_profile and role = 'admin') then return; end if;
  delete from auth.users where id = p_profile;   -- removes the login, its sessions and the profile
end $$;
revoke all on function public.fa_close_login(uuid) from public, anon, authenticated;

-- Remove a student, parent or coach. Someone with history (attendance, payments, sessions taught) is archived,
-- so past bills, receipts and reports stay correct; someone without history is deleted. Their login is closed either way.
-- With p_preview = true nothing changes: it only says what would happen (for the confirmation window).
create or replace function public.remove_person(p_kind text, p_id uuid, p_preview boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare nm text; hist boolean; kids text[]; kls text[]; owed numeric := 0; prof uuid; r record;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if p_kind = 'student' then
    select name, profile_id into nm, prof from students where id = p_id; if not found then raise exception 'Student not found'; end if;
    hist := exists (select 1 from attendance where student_id = p_id);
  elsif p_kind = 'parent' then
    select name, profile_id into nm, prof from parents where id = p_id; if not found then raise exception 'Parent not found'; end if;
    select coalesce(array_agg(name order by name), '{}') into kids from students where parent_id = p_id and status <> 'Archived';
    select coalesce(outstanding, 0) into owed from v_family_balance where parent_id = p_id;
    hist := exists (select 1 from payments where parent_id = p_id) or exists (select 1 from attendance a join students st on st.id = a.student_id where st.parent_id = p_id);
  elsif p_kind = 'coach' then
    select name, profile_id into nm, prof from coaches where id = p_id; if not found then raise exception 'Coach not found'; end if;
    select coalesce(array_agg(name order by name), '{}') into kls from classes where coach_id = p_id;
    hist := exists (select 1 from coach_attendance where coach_id = p_id) or exists (select 1 from sessions where coach_id = p_id and (submitted or date < fa_today()));
  else raise exception 'Unknown kind'; end if;

  if p_preview then
    return jsonb_build_object('name', nm, 'action', case when hist then 'archive' else 'delete' end, 'children', to_jsonb(coalesce(kids, '{}')),
      'classes', to_jsonb(coalesce(kls, '{}')), 'outstanding', owed, 'has_login', prof is not null);
  end if;

  if p_kind = 'student' then
    perform fa_close_login(prof);
    if hist then update students set status = 'Archived', profile_id = null where id = p_id;
    else update registrations set student_id = null where student_id = p_id; delete from students where id = p_id; end if;
  elsif p_kind = 'parent' then
    for r in select id, profile_id from students where parent_id = p_id loop perform fa_close_login(r.profile_id); end loop;
    perform fa_close_login(prof);
    if hist then
      update students set status = 'Archived', profile_id = null where parent_id = p_id;
      update parents set status = 'Archived', profile_id = null where id = p_id;
    else
      update registrations set student_id = null where student_id in (select id from students where parent_id = p_id);
      delete from students where parent_id = p_id;
      update sms_queue set parent_id = null where parent_id = p_id;
      delete from parents where id = p_id;
    end if;
  else
    perform fa_close_login(prof);
    update classes set coach_id = null where coach_id = p_id;
    update sessions set coach_id = null where coach_id = p_id and not submitted and date >= fa_today();
    if hist then update coaches set status = 'Archived', profile_id = null where id = p_id;
    else update sessions set coach_id = null where coach_id = p_id; delete from coaches where id = p_id; end if;
  end if;
  perform log_audit((case when hist then 'Archived ' else 'Deleted ' end) || p_kind || ' ' || nm);
  return jsonb_build_object('name', nm, 'action', case when hist then 'archived' else 'deleted' end);
end $$;

-- Bring an archived person back (a new app login can then be created under App logins).
create or replace function public.restore_person(p_kind text, p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if p_kind = 'student' then update students set status = 'Active' where id = p_id and status = 'Archived' returning name into nm;
  elsif p_kind = 'parent' then update parents set status = 'Active' where id = p_id and status = 'Archived' returning name into nm;
  elsif p_kind = 'coach' then update coaches set status = 'Active' where id = p_id and status = 'Archived' returning name into nm;
  else raise exception 'Unknown kind'; end if;
  if nm is null then raise exception 'Nothing to restore'; end if;
  perform log_audit('Restored ' || p_kind || ' ' || nm);
end $$;

-- ---------- importing students and parents from a spreadsheet ----------
-- Rows: [{"row":2,"student":"...","dob":"2015-05-12","gender":"M","class":"<class id>","parent":"...","phone":"7771234","email":"...","discount":10,"joined":"2026-01-05"}]
-- Rows with the same parent phone become one family; an existing parent with that phone is reused.
-- A child already in the app under the same parent (same name) is skipped, so importing twice is safe.
-- With p_preview = true nothing is saved: the result only says what would happen.
create or replace function public.import_people(p_rows jsonb, p_preview boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb; i int := 0; nm text; pnm text; ph text; em text; d date; jn date; g text; cid uuid; disc numeric; pid uuid;
        errs jsonb := '[]'; skipped jsonb := '[]'; fam jsonb := '{}'; new_par int := 0; old_par int := 0; new_stu int := 0; key text;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 3000 then raise exception 'Send between 1 and 3000 rows'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    i := coalesce((r->>'row')::int, i + 1);
    nm := left(nullif(trim(regexp_replace(coalesce(r->>'student', ''), '\s+', ' ', 'g')), ''), 100);
    pnm := left(nullif(trim(regexp_replace(coalesce(r->>'parent', ''), '\s+', ' ', 'g')), ''), 100);
    ph := fa_phone(nullif(trim(coalesce(r->>'phone', '')), ''));
    em := lower(nullif(trim(coalesce(r->>'email', '')), ''));
    if nm is null then errs := errs || jsonb_build_object('row', i, 'error', 'Student name is missing'); continue; end if;
    if pnm is null and ph is null then errs := errs || jsonb_build_object('row', i, 'error', 'Parent name or phone is missing'); continue; end if;
    if nullif(trim(coalesce(r->>'phone', '')), '') is not null and ph is null then errs := errs || jsonb_build_object('row', i, 'error', 'Parent phone is not a valid number'); continue; end if;
    if em is not null and em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then em := null; end if;
    begin d := nullif(r->>'dob', '')::date; exception when others then errs := errs || jsonb_build_object('row', i, 'error', 'Date of birth is not a date'); continue; end;
    if d is not null and (d > fa_today() or d < date '1950-01-01') then errs := errs || jsonb_build_object('row', i, 'error', 'Date of birth looks wrong'); continue; end if;
    begin jn := coalesce(nullif(r->>'joined', '')::date, fa_today()); exception when others then jn := fa_today(); end;
    g := case upper(left(coalesce(r->>'gender', ''), 1)) when 'M' then 'M' when 'F' then 'F' when 'B' then 'M' when 'G' then 'F' end;
    begin cid := nullif(r->>'class', '')::uuid; exception when others then cid := null; end;
    if cid is not null and not exists (select 1 from classes where id = cid) then cid := null; end if;
    disc := least(100, greatest(0, coalesce(nullif(regexp_replace(coalesce(r->>'discount', ''), '[^0-9.]', '', 'g'), '')::numeric, 0)));
    -- family: by phone, otherwise by parent name
    key := coalesce(ph, 'name:' || lower(pnm));
    pid := (fam->>key)::uuid;
    if pid is null then
      if ph is not null then select id into pid from parents where status <> 'Archived' and fa_phone(phone) = ph order by created_at limit 1; end if;  -- without a phone, never guess an existing family
      if pid is not null then old_par := old_par + 1;
      else
        new_par := new_par + 1;
        if p_preview then pid := gen_random_uuid();
        else insert into parents(name, phone, email) values (coalesce(pnm, 'Parent of ' || nm), ph, em) returning id into pid; end if;
      end if;
      fam := fam || jsonb_build_object(key, pid);
    end if;
    if exists (select 1 from students where parent_id = pid and lower(name) = lower(nm) and status <> 'Archived') then
      skipped := skipped || jsonb_build_object('row', i, 'reason', nm || ' is already in the app'); continue;
    end if;
    new_stu := new_stu + 1;
    if not p_preview then
      insert into students(name, dob, gender, class_id, parent_id, discount, joined) values (nm, d, g, cid, pid, disc, jn);
    end if;
  end loop;
  if not p_preview then perform log_audit('Imported ' || new_stu || ' students and ' || new_par || ' new parents from a spreadsheet'); end if;
  return jsonb_build_object('students', new_stu, 'new_parents', new_par, 'existing_parents', old_par, 'skipped', skipped, 'errors', errs);
end $$;

-- ---------- absences ----------
-- A parent (or the student) tells the academy in advance that the child will miss a session.
create or replace function public.report_absence(p_session uuid, p_student uuid, p_reason text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare st students; se sessions; k classes; r text := fa_reason(p_reason);
begin
  select * into st from students where id = p_student;
  if not found or not (coalesce(st.parent_id = my_parent_id(), false) or coalesce(st.profile_id = auth.uid(), false)) then raise exception 'You can only report absences for your own children'; end if;
  select * into se from sessions where id = p_session;
  if not found or se.class_id is distinct from st.class_id then raise exception 'This session is not in your child''s class'; end if;
  if se.status = 'Cancelled' then raise exception 'This session is already cancelled'; end if;
  if se.submitted or se.date < fa_today() then raise exception 'This session has already taken place'; end if;
  if r is null then raise exception 'Please choose a reason from the list'; end if;
  insert into absence_notices(session_id, student_id, reason, note, created_by) values (p_session, p_student, r, nullif(left(trim(coalesce(p_note, '')), 200), ''), auth.uid())
    on conflict (session_id, student_id) do update set reason = excluded.reason, note = excluded.note, created_by = excluded.created_by, created_at = now();
  select * into k from classes where id = se.class_id;
  perform notify_profile(co.profile_id, st.name || ' will miss ' || k.name || ' on ' || to_char(se.date, 'DD Mon') || ' — ' || r, 'absent')
    from coaches co where co.id = coalesce(se.coach_id, k.coach_id) and co.profile_id is not null;
  perform notify_admins('Absence reported: ' || st.name || ', ' || k.name || ' on ' || to_char(se.date, 'DD Mon') || ' — ' || r, 'absent');
end $$;

create or replace function public.cancel_absence_notice(p_session uuid, p_student uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from students where id = p_student and (parent_id = my_parent_id() or profile_id = auth.uid())) then raise exception 'Not allowed'; end if;
  delete from absence_notices n using sessions se where n.session_id = p_session and n.student_id = p_student and se.id = n.session_id and not se.submitted;
end $$;

-- The administrator decides whether an absence in a monthly-fee class is charged.
create or replace function public.review_absence(p_session uuid, p_student uuid, p_charge boolean) returns void
language plpgsql security definer set search_path = public as $$
declare a attendance; nm text; d date; kn text;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  select * into a from attendance where session_id = p_session and student_id = p_student;
  if not found or a.status not in ('A','E') then raise exception 'This is not an absence'; end if;
  update attendance set decision = case when p_charge then 'charge' else 'waive' end, reviewed_by = auth.uid(), reviewed_at = now()
   where session_id = p_session and student_id = p_student;
  select st.name, se.date, k.name into nm, d, kn from students st, sessions se join classes k on k.id = se.class_id where st.id = p_student and se.id = p_session;
  perform log_audit((case when p_charge then 'Charged' else 'Did not charge' end) || ' absence: ' || nm || ', ' || kn || ' ' || to_char(d, 'DD Mon') || ' (' || coalesce(a.reason, 'no reason') || ')');
  if not p_charge and a.decision is distinct from 'waive' then
    perform notify_family(p_student, 'The absence of ' || nm || ' from ' || kn || ' on ' || to_char(d, 'DD Mon') || ' will not be charged.', 'Your absence on ' || to_char(d, 'DD Mon') || ' will not be charged.', 'bill');
  end if;
end $$;

-- ---------- sessions ----------
create or replace function public.generate_class_sessions(p_class uuid, p_from date, p_to date) returns int
language plpgsql security definer set search_path = public as $$
declare c classes; d date; n int := 0;
begin
  if not is_admin() and auth.uid() is not null then raise exception 'Only administrators can schedule sessions'; end if;
  select * into c from classes where id = p_class; if not found or not c.active then return 0; end if;
  for d in select generate_series(p_from, p_to, interval '1 day')::date loop
    if extract(dow from d)::int = any (c.days) then
      insert into sessions(class_id, date, start_time, end_time, location, rate, coach_id)
      values (c.id, d, c.start_time, c.end_time, c.location, c.fee, c.coach_id) on conflict do nothing;
      if found then n := n + 1; end if;
    end if;
  end loop;
  return n;
end $$;

create or replace function public.extend_schedules(p_weeks int default 8) returns int
language plpgsql security definer set search_path = public as $$
declare c record; n int := 0;
begin
  if auth.uid() is not null and not is_admin() then raise exception 'Only administrators can schedule sessions'; end if;  -- null uid = scheduled job
  for c in select id from classes where active loop n := n + generate_class_sessions(c.id, fa_today(), fa_today() + p_weeks * 7); end loop;
  perform log_audit('Generated ' || n || ' sessions for the next ' || p_weeks || ' weeks');
  return n;
end $$;

create or replace function public.create_sessions(p_class uuid, p_date date, p_start time, p_end time, p_location text default null, p_repeat int default 0)
returns int language plpgsql security definer set search_path = public as $$
declare c classes; i int; n int := 0;
begin
  if not is_admin() then raise exception 'Only administrators can create sessions'; end if;
  select * into c from classes where id = p_class; if not found then raise exception 'Class not found'; end if;
  if not c.active then raise exception 'This class has been removed'; end if;
  for i in 0..greatest(0, least(p_repeat, 52)) loop
    insert into sessions(class_id, date, start_time, end_time, location, rate, coach_id, note)
    values (c.id, p_date + i * 7, p_start, p_end, coalesce(nullif(p_location, ''), c.location), c.fee, c.coach_id, 'Extra session') on conflict do nothing;
    if found then n := n + 1; end if;
  end loop;
  perform notify_profile((select profile_id from coaches where id = c.coach_id), 'New session for ' || c.name || ' on ' || to_char(p_date, 'DD Mon') || ' at ' || to_char(p_start, 'HH24:MI'), 'class');
  perform log_audit('Created ' || n || ' session(s) for ' || c.name);
  return n;
end $$;

create or replace function public.cancel_session(p_session uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare s sessions; c classes; st record;
begin
  if not is_admin() then raise exception 'Only administrators can cancel sessions'; end if;
  select * into s from sessions where id = p_session; if not found then raise exception 'Session not found'; end if;
  if s.submitted then raise exception 'Attendance is already submitted for this session'; end if;
  select * into c from classes where id = s.class_id;
  update sessions set status = 'Cancelled', note = p_reason where id = p_session;
  for st in select id from students where class_id = s.class_id and status = 'Active' loop
    perform notify_family(st.id, c.name || ' on ' || to_char(s.date, 'DD Mon') || ' is cancelled — ' || p_reason,
                                 c.name || ' on ' || to_char(s.date, 'DD Mon') || ' is cancelled', 'cancel');
  end loop;
  perform notify_profile((select profile_id from coaches where id = s.coach_id), c.name || ' on ' || to_char(s.date, 'DD Mon') || ' is cancelled — ' || p_reason, 'cancel');
  perform sms_class_parents(s.class_id, 'cancel', 'Fauzan Academy: ' || c.name || ' on ' || to_char(s.date, 'Dy DD Mon') || ' at ' || to_char(s.start_time, 'HH24:MI') || ' is cancelled (' || p_reason || ').', 'cancel:' || s.id);
  perform log_audit('Cancelled ' || c.name || ' ' || to_char(s.date, 'DD Mon YYYY') || ' (' || p_reason || ')');
end $$;

-- class changes flow to future, unsubmitted sessions only
create or replace function public.trg_class_changed() returns trigger language plpgsql security definer set search_path = public as $$
declare st record;
begin
  -- each change flows only to future, unsubmitted sessions; extra sessions keep their own time and place
  if new.fee is distinct from old.fee then
    update sessions set rate = new.fee where class_id = new.id and date >= fa_today() and not submitted and status <> 'Cancelled';
  end if;
  if new.coach_id is distinct from old.coach_id then
    update sessions set coach_id = new.coach_id where class_id = new.id and date >= fa_today() and not submitted and status <> 'Cancelled';
  end if;
  if new.location is distinct from old.location then
    update sessions set location = new.location where class_id = new.id and date >= fa_today() and not submitted and status <> 'Cancelled' and location = old.location;
  end if;
  if new.start_time is distinct from old.start_time or new.end_time is distinct from old.end_time then
    update sessions s set start_time = new.start_time, end_time = new.end_time
     where s.class_id = new.id and s.date >= fa_today() and not s.submitted and s.status <> 'Cancelled'
       and s.start_time = old.start_time and s.end_time = old.end_time
       and not exists (select 1 from sessions x where x.class_id = s.class_id and x.date = s.date and x.start_time = new.start_time and x.id <> s.id);
  end if;
  if new.fee is distinct from old.fee then
    perform log_audit('Changed ' || new.name || ' fee from MVR ' || old.fee || ' to MVR ' || new.fee || ' (future sessions only)');
  end if;
  if new.days is distinct from old.days then
    delete from sessions s where s.class_id = new.id and s.date >= fa_today() and not s.submitted
      and not exists (select 1 from attendance a where a.session_id = s.id)
      and not (extract(dow from s.date)::int = any (new.days));
    perform generate_class_sessions(new.id, fa_today(), fa_today() + 56);
  end if;
  if new.start_time is distinct from old.start_time or new.location is distinct from old.location or new.days is distinct from old.days then
    for st in select id from students where class_id = new.id and status = 'Active' loop
      perform notify_family(st.id, 'Schedule change for ' || new.name || ': ' || to_char(new.start_time, 'HH24:MI') || '–' || to_char(new.end_time, 'HH24:MI') || ' at ' || new.location,
                                   'Schedule change for ' || new.name, 'class');
    end loop;
    perform notify_profile((select profile_id from coaches where id = new.coach_id), 'Schedule change for ' || new.name, 'class');
    perform sms_class_parents(new.id, 'schedule', 'Fauzan Academy: New schedule for ' || new.name || ': ' || fa_days(new.days) || ' ' || to_char(new.start_time, 'HH24:MI') || '-' || to_char(new.end_time, 'HH24:MI') || ' at ' || new.location || '.');
  end if;
  return new;
end $$;
drop trigger if exists class_changed on public.classes;
create trigger class_changed after update on public.classes for each row execute function public.trg_class_changed();

create or replace function public.trg_class_created() returns trigger language plpgsql security definer set search_path = public as $$
begin perform generate_class_sessions(new.id, fa_today(), fa_today() + 56); return new; end $$;
drop trigger if exists class_created on public.classes;
create trigger class_created after insert on public.classes for each row execute function public.trg_class_created();

-- ---------- attendance ----------
create or replace function public.submit_attendance(p_session uuid, p_marks jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare s sessions; c classes; k text; j jsonb; v text; rsn text; nt text; prev text; who text; admin boolean := is_admin(); nm text;
begin
  select * into s from sessions where id = p_session; if not found then raise exception 'Session not found'; end if;
  select * into c from classes where id = s.class_id;
  if not admin and (my_coach_id() is null or my_coach_id() is distinct from coalesce(s.coach_id, c.coach_id)) then
    raise exception 'You are not the coach for this session'; end if;
  if s.status = 'Cancelled' then raise exception 'This session was cancelled'; end if;
  if not admin and s.submitted then raise exception 'Attendance is already submitted. Ask the administrator for a correction.'; end if;
  if not admin and s.date > fa_today() then raise exception 'You can only mark attendance on or after the session date'; end if;
  for k, j in select * from jsonb_each(p_marks) loop
    -- each mark is "P" / "A" / ... or {"s": "A", "r": "Sick", "n": "optional note"}
    v := case jsonb_typeof(j) when 'string' then j #>> '{}' else j ->> 's' end;
    if v is null or v not in ('P','A','L','E') then raise exception 'Invalid status %', v; end if;
    rsn := null; nt := null;
    if v in ('A','E') then
      rsn := coalesce(fa_reason(case when jsonb_typeof(j) = 'object' then j ->> 'r' end),
                      (select reason from absence_notices where session_id = s.id and student_id = k::uuid), 'No reason given');
      nt := nullif(left(trim(coalesce(case when jsonb_typeof(j) = 'object' then j ->> 'n' end, (select note from absence_notices where session_id = s.id and student_id = k::uuid), '')), 200), '');
    end if;
    if not exists (select 1 from students where id = k::uuid and (class_id = s.class_id or exists (select 1 from attendance where session_id = s.id and student_id = k::uuid))) then
      raise exception 'Student is not in this class'; end if;
    select status into prev from attendance where session_id = s.id and student_id = k::uuid;
    insert into attendance(session_id, student_id, status, marked_by, marked_at, reason, note) values (s.id, k::uuid, v, auth.uid(), now(), rsn, nt)
      on conflict (session_id, student_id) do update set status = excluded.status, marked_by = excluded.marked_by, marked_at = now(),
        reason = excluded.reason, note = excluded.note,
        decision = case when excluded.status in ('A','E') and attendance.status in ('A','E') then attendance.decision end;
    if prev is distinct from v then
      select name into nm from students where id = k::uuid;
      who := case v when 'P' then 'Present' when 'A' then 'Absent' when 'L' then 'Late' else 'Excused' end;
      perform notify_family(k::uuid,
        case when v = 'A' then nm || ' was absent from ' || c.name || ' on ' || to_char(s.date, 'DD Mon') || ' (' || rsn || ')' else nm || ' was marked ' || who || ' — ' || c.name || ', ' || to_char(s.date, 'DD Mon') end,
        'You were marked ' || who || ' — ' || c.name || ', ' || to_char(s.date, 'DD Mon'),
        case when v = 'A' then 'absent' else 'att' end);
      if v = 'A' then
        perform queue_parent_sms((select parent_id from students where id = k::uuid), 'absent',
          'Fauzan Academy: ' || nm || ' was absent from ' || c.name || ' on ' || to_char(s.date, 'Dy DD Mon') || '.', 'absent:' || s.id || ':' || k);
      end if;
    end if;
  end loop;
  update sessions set submitted = true, status = 'Completed', submitted_at = coalesce(submitted_at, now()) where id = s.id;
  if not admin then
    insert into coach_attendance(session_id, coach_id, status, hours)
    values (s.id, my_coach_id(), 'Present', round(extract(epoch from (s.end_time - s.start_time)) / 3600, 2)) on conflict (session_id) do nothing;
  end if;
  perform log_audit(case when admin and s.submitted then 'Corrected attendance — ' else 'Submitted attendance — ' end || c.name || ' ' || to_char(s.date, 'DD Mon YYYY'));
end $$;

create or replace function public.request_correction(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select se.date, c.name into s from sessions se join classes c on c.id = se.class_id where se.id = p_session and (se.coach_id = my_coach_id() or is_admin());
  if not found then raise exception 'Session not found'; end if;
  perform notify_admins(coalesce((select full_name from profiles where id = auth.uid()), 'A coach') || ' requested a correction for ' || s.name || ' on ' || to_char(s.date, 'DD Mon'), 'att');
end $$;

create or replace function public.set_coach_attendance(p_session uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if not is_admin() then raise exception 'Only administrators can mark coach attendance'; end if;
  if p_status not in ('Present','Late','Absent') then raise exception 'Invalid status'; end if;
  select se.*, c.name cname into s from sessions se join classes c on c.id = se.class_id where se.id = p_session;
  if not found then raise exception 'Session not found'; end if;
  insert into coach_attendance(session_id, coach_id, status, hours, approved, approved_by)
  values (s.id, s.coach_id, p_status, case when p_status = 'Absent' then 0 else round(extract(epoch from (s.end_time - s.start_time)) / 3600, 2) end, true, auth.uid())
  on conflict (session_id) do update set status = excluded.status, hours = excluded.hours, approved = true, approved_by = auth.uid();
  perform notify_profile((select profile_id from coaches where id = s.coach_id), 'Your attendance for ' || s.cname || ' on ' || to_char(s.date, 'DD Mon') || ' was recorded as ' || p_status, 'att');
  perform log_audit('Coach attendance — ' || s.cname || ' ' || to_char(s.date, 'DD Mon') || ': ' || p_status);
end $$;

-- ---------- registrations ----------
create or replace function public.approve_registration(p_reg uuid, p_class uuid) returns json
language plpgsql security definer set search_path = public as $$
declare r registrations; pid uuid; sid uuid; c classes;
begin
  if not is_admin() then raise exception 'Only administrators can approve registrations'; end if;
  select * into r from registrations where id = p_reg and status = 'Pending'; if not found then raise exception 'Registration not found or already processed'; end if;
  select * into c from classes where id = p_class; if not found then raise exception 'Class not found'; end if;
  select id into pid from parents where regexp_replace(coalesce(phone, ''), '\D', '', 'g') = regexp_replace(r.phone, '\D', '', 'g') limit 1;
  if pid is null then insert into parents(name, phone, email) values (r.parent_name, r.phone, nullif(r.email, '')) returning id into pid; end if;
  insert into students(name, dob, gender, class_id, parent_id, photo_consent) values (r.student_name, r.dob, nullif(r.gender, ''), p_class, pid, r.photo_consent) returning id into sid;
  update registrations set status = 'Approved', student_id = sid where id = r.id;
  perform notify_profile((select profile_id from parents where id = pid), r.student_name || ' has been accepted into ' || c.name || '. Welcome to Fauzan Academy!', 'class');
  perform notify_profile((select profile_id from coaches where id = c.coach_id), 'New student assigned to ' || c.name || ': ' || r.student_name, 'class');
  perform queue_parent_sms(pid, 'approved', 'Fauzan Academy: ' || r.student_name || ' is accepted into ' || c.name || ' (' || fa_days(c.days) || ' ' || to_char(c.start_time, 'HH24:MI') || ', ' || c.location || '). Welcome!', 'approved:' || r.id);
  perform log_audit('Approved registration — ' || r.student_name || ' → ' || c.name);
  return json_build_object('student_id', sid, 'parent_id', pid, 'parent_has_account', (select profile_id is not null from parents where id = pid));
end $$;

create or replace function public.reject_registration(p_reg uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Only administrators can reject registrations'; end if;
  update registrations set status = 'Rejected' where id = p_reg and status = 'Pending';
  perform log_audit('Rejected registration — ' || (select student_name from registrations where id = p_reg));
end $$;

create or replace function public.trg_registration_new() returns trigger language plpgsql security definer set search_path = public as $$
declare ph text;
begin
  perform notify_admins('New registration: ' || new.student_name || coalesce(' (' || new.program || ')', ''), 'reg');
  for ph in select trim(x) from unnest(string_to_array(coalesce((select sms->>'admin_phones' from settings where id = 1), ''), ',')) x where trim(x) <> '' loop
    perform queue_sms(ph, 'new_registration', 'Fauzan Academy: New registration - ' || new.student_name || coalesce(' (' || new.program || ')', '') || '. Parent ' || new.parent_name || ' ' || new.phone || '.', null, 'reg:' || new.id || ':' || ph);
  end loop;
  return new;
end $$;
drop trigger if exists registration_new on public.registrations;
create trigger registration_new after insert on public.registrations for each row execute function public.trg_registration_new();

-- ---------- payments ----------
create or replace function public.trg_payment_new() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'Pending' and coalesce(current_setting('fa.silent', true), '') <> '1' then
    perform notify_admins('Payment proof uploaded by ' || (select name from parents where id = new.parent_id) || ' (MVR ' || new.amount || ')', 'bill');
  end if; return new;
end $$;
drop trigger if exists payment_new on public.payments;
create trigger payment_new after insert on public.payments for each row execute function public.trg_payment_new();

create or replace function public.verify_payment(p_payment uuid, p_ok boolean) returns text
language plpgsql security definer set search_path = public as $$
declare p payments; rc text; pname text;
begin
  if not is_admin() then raise exception 'Only administrators can verify payments'; end if;
  select * into p from payments where id = p_payment and status = 'Pending'; if not found then raise exception 'Payment not found or already processed'; end if;
  select name into pname from parents where id = p.parent_id;
  if p_ok then
    rc := 'RCP-' || to_char(fa_today(), 'YYMM') || '-' || fa_pad(nextval('receipt_seq'), 4);
    update payments set status = 'Verified', receipt_no = rc, verified_at = now(), verified_by = auth.uid() where id = p.id;
    insert into transactions(type, date, amount, category, description, method, reference, payment_id)
    values ('Income', fa_today(), p.amount, 'Training fees', 'Training fees — ' || pname, p.method, p.reference, p.id);
    perform notify_profile((select profile_id from parents where id = p.parent_id), 'Payment of MVR ' || p.amount || ' approved — receipt ' || rc, 'bill');
    perform log_audit('Verified payment MVR ' || p.amount || ' from ' || pname);
  else
    update payments set status = 'Rejected', verified_at = now(), verified_by = auth.uid() where id = p.id;
    perform notify_profile((select profile_id from parents where id = p.parent_id), 'Payment slip ' || coalesce(p.reference, '') || ' could not be verified — please contact the office', 'bill');
    perform queue_parent_sms(p.parent_id, 'slip_rejected', 'Fauzan Academy: Your payment slip ' || coalesce(nullif(p.reference, ''), '') || ' (MVR ' || to_char(p.amount, 'FM999,990.00') || ') could not be verified. Please contact the office.', 'rejected:' || p.id);
    perform log_audit('Rejected payment slip ' || coalesce(p.reference, '') || ' from ' || pname);
  end if;
  return rc;
end $$;

create or replace function public.record_payment(p_parent uuid, p_month text, p_amount numeric, p_method text, p_ref text) returns text
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if not is_admin() then raise exception 'Only administrators can record payments'; end if;
  perform set_config('fa.silent', '1', true);
  insert into payments(parent_id, month, amount, method, reference, status) values (p_parent, p_month, p_amount, p_method, coalesce(nullif(p_ref, ''), 'CASH-' || to_char(now(), 'YYMMDDHH24MI')), 'Pending') returning id into pid;
  return verify_payment(pid, true);
end $$;

create or replace function public.send_invoices(p_month text) returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  if not is_admin() then raise exception 'Only administrators can send invoices'; end if;
  for r in select c.parent_id, sum(c.net) total from v_charges c where c.month = p_month group by c.parent_id having sum(c.net) > 0 loop
    perform notify_profile((select profile_id from parents where id = r.parent_id), 'New invoice for ' || to_char(to_date(p_month || '-01', 'YYYY-MM-DD'), 'FMMonth YYYY') || ': MVR ' || r.total, 'bill');
    n := n + 1;
  end loop;
  insert into invoices_sent(month) values (p_month) on conflict (month) do update set sent_at = now();
  perform log_audit('Generated ' || n || ' invoices for ' || p_month);
  return n;
end $$;

-- ---------- announcements ----------
drop function if exists public.send_announcement(text, text, text);
create or replace function public.send_announcement(p_audience text, p_label text, p_message text, p_sms boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare n int; r record; aid uuid := gen_random_uuid();
begin
  if not is_admin() then raise exception 'Only administrators can send announcements'; end if;
  with r as (
    select profile_id p from parents where p_audience in ('all','parents')
    union select profile_id from students where p_audience in ('all','students') and status = 'Active'
    union select profile_id from coaches where p_audience in ('all','coaches') and status = 'Active'
    union select pa.profile_id from students s join parents pa on pa.id = s.parent_id where p_audience = 'class:' || s.class_id::text and s.status = 'Active'
    union select s.profile_id from students s where p_audience = 'class:' || s.class_id::text and s.status = 'Active'
  ), ins as (insert into notifications(recipient, text, kind) select p, '📣 ' || p_message, 'info' from r where p is not null returning 1)
  select count(*) into n from ins;
  insert into announcements(audience, audience_label, message, recipients) values (p_audience, p_label, p_message, n);
  if p_sms then   -- by SMS to families (and coaches) in the chosen group
    for r in select distinct s.parent_id from students s where s.status = 'Active' and s.parent_id is not null
               and (p_audience in ('all','parents','students') or p_audience = 'class:' || s.class_id::text) loop
      perform queue_parent_sms(r.parent_id, 'announcement', 'Fauzan Academy: ' || p_message, 'ann:' || aid || ':' || r.parent_id);
    end loop;
    if p_audience in ('all','coaches') then
      for r in select id, phone from coaches where status = 'Active' loop perform queue_sms(r.phone, 'announcement', 'Fauzan Academy: ' || p_message, null, 'ann:' || aid || ':c' || r.id); end loop;
    end if;
  end if;
  perform log_audit('Sent announcement to ' || n || ' users' || case when p_sms then ' (with SMS)' else '' end);
  return n;
end $$;

create or replace function public.mark_notifications_read(p_id uuid default null) returns void
language sql security definer set search_path = public
as $$ update notifications set read = true where recipient = auth.uid() and (p_id is null or id = p_id) $$;

-- ---------- public website (the only thing visitors can read) ----------
create or replace function public.get_public_site() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'academy', (select jsonb_build_object('name', academy->>'name', 'phone', academy->>'phone', 'whatsapp', academy->>'whatsapp', 'email', academy->>'email', 'address', academy->>'address') from settings where id = 1),
    'website', (select clean_website(website) || jsonb_build_object('banner', case when (website->>'banner_until') ~ '^\d{4}-\d{2}-\d{2}$' and (website->>'banner_until')::date < (now() at time zone 'Indian/Maldives')::date then '' else left(coalesce(website->>'banner', ''), 90) end) from settings where id = 1),
    'programs', (select coalesce(json_agg(json_build_object('name', p.name, 'icon', p.icon,
                    'description', p.website_description, 'age_range', p.website_age_range, 'features', p.website_features,
                    'schedule', (select coalesce(json_agg(json_build_object('days', k.days, 'start', to_char(k.start_time, 'HH24:MI'), 'end', to_char(k.end_time, 'HH24:MI'))), '[]') from classes k where k.program_id = p.id and k.active))), '[]')
                 from programs p where p.active and p.website_visible),
    'items', (select coalesce(json_agg(json_build_object('kind', si.kind, 'title', coalesce(c.name, si.title), 'body', case when c.id is not null then array_to_string(c.quals, E'\n') else si.body end, 'date', si.date, 'category', si.category, 'image_path', si.image_path,
                    'photo_path', case when si.kind = 'coach' and si.image_path is null then c.photo_path else null end) order by si.sort, si.date desc), '[]')
              from site_items si left join coaches c on si.kind = 'coach' and c.id = si.coach_id where si.published),
    'stats', json_build_object('students', (select count(*) from students where status = 'Active'), 'coaches', (select count(*) from coaches where status = 'Active'),
                               'programs', (select count(*) from programs where active and website_visible), 'achievements', (select count(*) from site_items where kind = 'achievement' and published)))
$$;

create table if not exists public.registration_attempts (id bigint generated always as identity primary key, ip text, at timestamptz not null default now());
create index if not exists registration_attempts_at on public.registration_attempts(at);
create index if not exists registrations_created_at_idx on public.registrations(created_at);

drop function if exists public.submit_registration(jsonb, text);

-- Public callers can submit applications through this function, but cannot access the table directly.
create or replace function public.submit_registration(p jsonb) returns void language plpgsql security definer set search_path = public as $$
declare clean text; student_dob date;
begin
  if p is null or jsonb_typeof(p) <> 'object' or octet_length(p::text) > 10000 then raise exception 'Invalid application'; end if;
  if jsonb_typeof(p->'student_name') is distinct from 'string' or jsonb_typeof(p->'parent_name') is distinct from 'string' or jsonb_typeof(p->'phone') is distinct from 'string' then raise exception 'Invalid application'; end if;
  if (p ? 'dob' and jsonb_typeof(p->'dob') not in ('string', 'null'))
    or (p ? 'gender' and jsonb_typeof(p->'gender') not in ('string', 'null'))
    or (p ? 'program' and jsonb_typeof(p->'program') not in ('string', 'null'))
    or (p ? 'email' and jsonb_typeof(p->'email') not in ('string', 'null'))
    or (p ? 'notes' and jsonb_typeof(p->'notes') not in ('string', 'null'))
    or (p ? 'photo_consent' and jsonb_typeof(p->'photo_consent') not in ('boolean', 'null')) then raise exception 'Invalid application'; end if;
  clean := regexp_replace(coalesce(p->>'phone', ''), '\D', '', 'g');
  if length(trim(coalesce(p->>'student_name', ''))) not between 2 and 100 or length(trim(coalesce(p->>'parent_name', ''))) not between 2 and 100 then raise exception 'Please enter the student and parent names'; end if;
  if length(clean) not between 7 and 15 then raise exception 'Please enter a valid phone number'; end if;
  if coalesce(p->>'email', '') <> '' and (length(p->>'email') > 120 or p->>'email' !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then raise exception 'Please enter a valid email'; end if;
  begin student_dob := nullif(p->>'dob', '')::date;
  exception when invalid_datetime_format or datetime_field_overflow then raise exception 'Please enter a valid date of birth'; end;
  if student_dob is not null and (age(fa_today(), student_dob) < interval '4 years' or age(fa_today(), student_dob) >= interval '19 years') then raise exception 'Students must be 4 to 18 years old'; end if;
  if (select count(*) from registrations where created_at > now() - interval '1 hour') >= 60 then raise exception 'The registration form is busy. Please try again later.'; end if;
  if (select count(*) from registrations where regexp_replace(phone, '\D', '', 'g') = clean and created_at > now() - interval '1 hour') >= 5 then raise exception 'Too many applications for this phone number. Please try again later.'; end if;
  insert into registrations(student_name, dob, gender, program, parent_name, phone, email, notes, photo_consent)
  values (trim(p->>'student_name'), student_dob, case when p->>'gender' in ('M','F') then p->>'gender' end,
          left(p->>'program', 60), trim(p->>'parent_name'), left(p->>'phone', 30), nullif(left(p->>'email', 120), ''),
          left(nullif(p->>'notes', ''), 1000), coalesce((p->>'photo_consent')::boolean, false));
end $$;

-- ---------- row level security ----------
do $$ declare t text; begin
  foreach t in array array['profiles','programs','coaches','classes','parents','students','sessions','attendance','coach_attendance','payments','transactions',
    'registrations','notifications','notification_prefs','push_subscriptions','announcements','audit_log','invoices_sent','settings','site_items','registration_attempts','sms_queue','fb_ignored','absence_notices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop; end $$;

drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists own_profile_lang on public.profiles;
create policy own_profile_lang on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());

-- Nothing is readable without logging in: the public website gets only what get_public_site() returns.
drop policy if exists read_programs on public.programs;  create policy read_programs on public.programs for select to authenticated using (true);
drop policy if exists read_classes on public.classes;    create policy read_classes on public.classes for select to authenticated using (id = any((select public.visible_class_ids())::uuid[]));
drop policy if exists read_coaches on public.coaches;    create policy read_coaches on public.coaches for select to authenticated using (id = any((select public.visible_coach_ids())::uuid[]));
drop policy if exists read_sessions on public.sessions;  create policy read_sessions on public.sessions for select to authenticated using (class_id = any((select public.visible_class_ids())::uuid[]));
drop policy if exists read_settings on public.settings;  create policy read_settings on public.settings for select to authenticated using (true);
drop policy if exists read_site on public.site_items;

drop policy if exists own_parent on public.parents;
create policy own_parent on public.parents for select to authenticated using (profile_id = (select auth.uid()));
drop policy if exists see_students on public.students;
create policy see_students on public.students for select to authenticated using (id = any((select public.visible_student_ids())::uuid[]));
drop policy if exists see_attendance on public.attendance;
create policy see_attendance on public.attendance for select to authenticated using (student_id = any((select public.visible_student_ids())::uuid[]));
drop policy if exists see_notices on public.absence_notices;
create policy see_notices on public.absence_notices for select to authenticated using (student_id = any((select public.visible_student_ids())::uuid[]));
drop policy if exists own_coach_att on public.coach_attendance;
create policy own_coach_att on public.coach_attendance for select to authenticated using (coach_id = (select public.my_coach_id()));

drop policy if exists own_payments on public.payments;
create policy own_payments on public.payments for select to authenticated using (parent_id = (select public.my_parent_id()));
drop policy if exists upload_payment on public.payments;
create policy upload_payment on public.payments for insert to authenticated
  with check (parent_id = public.my_parent_id() and status = 'Pending' and receipt_no is null and verified_at is null);

drop policy if exists public_register on public.registrations;   -- public submissions use the validated submit_registration function

drop policy if exists own_notes on public.notifications;
create policy own_notes on public.notifications for select to authenticated using (recipient = (select auth.uid()));
drop policy if exists own_prefs on public.notification_prefs;
create policy own_prefs on public.notification_prefs for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
drop policy if exists own_push on public.push_subscriptions;
create policy own_push on public.push_subscriptions for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- ---------- grants ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant usage on all sequences in schema public to authenticated;
grant select on public.v_charges, public.v_family_balance, public.v_month_billed, public.v_monthly_fees to authenticated;
revoke select, update on public.settings from authenticated;          -- the sms column stays private to administrators
grant select (id, late_charge, reg_fee, academy, website) on public.settings to authenticated;
grant update (late_charge, reg_fee, academy) on public.settings to authenticated;  -- website settings go through save_website()  -- rows still limited to admins by row security
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.notify_profile(uuid,text,text), public.notify_admins(text,text), public.notify_family(uuid,text,text,text), public.log_audit(text) from authenticated;
revoke execute on function public.fa_close_login(uuid) from authenticated;   -- internal: only remove_person() may close a login
revoke execute on function public.queue_sms(text,text,text,uuid,text), public.queue_parent_sms(uuid,text,text,text), public.sms_class_parents(uuid,text,text,text),
  public.claim_sms(int), public.finish_sms(uuid,boolean,text,text) from authenticated;
grant execute on function public.claim_sms(int), public.finish_sms(uuid,boolean,text,text), public.daily_jobs() to service_role;
revoke execute on function public.submit_registration(jsonb) from public, authenticated;
grant execute on function public.submit_registration(jsonb) to anon, service_role;
grant execute on function public.get_public_site() to anon, authenticated;
grant execute on function public.public_coach_photo_visible(text) to anon;
grant usage on schema public to service_role;

-- realtime for in-app notifications
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if; end $$;

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('site', 'site', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('slips', 'slips', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('receipts', 'receipts', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('photos', 'photos', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists fa_site_read on storage.objects;    -- site images are served through the public bucket URL; no listing
drop policy if exists fa_admin_files on storage.objects;  create policy fa_admin_files on storage.objects for all to authenticated using (bucket_id in ('site','slips','receipts','photos') and public.is_admin()) with check (bucket_id in ('site','slips','receipts','photos') and public.is_admin());
drop policy if exists fa_slip_upload on storage.objects;  create policy fa_slip_upload on storage.objects for insert to authenticated with check (bucket_id = 'slips' and (storage.foldername(name))[1] = public.my_parent_id()::text);
drop policy if exists fa_slip_read on storage.objects;    create policy fa_slip_read on storage.objects for select to authenticated using (bucket_id = 'slips' and (storage.foldername(name))[1] = public.my_parent_id()::text);
drop policy if exists fa_photo_read on storage.objects;   create policy fa_photo_read on storage.objects for select to authenticated using (bucket_id = 'photos' and public.photo_visible(name));
grant select on storage.objects to anon;
drop policy if exists fa_public_coach_photo on storage.objects; create policy fa_public_coach_photo on storage.objects for select to anon using (bucket_id = 'photos' and public.public_coach_photo_visible(name));
drop policy if exists fa_coach_child_photo on storage.objects; create policy fa_coach_child_photo on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.coach_teaches((storage.foldername(name))[1]));
drop policy if exists fa_coach_photo_up on storage.objects; create policy fa_coach_photo_up on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (storage.foldername(name))[1] = 'coaches' and (storage.foldername(name))[2] = public.my_coach_id()::text);
drop policy if exists fa_coach_photo_upd on storage.objects; create policy fa_coach_photo_upd on storage.objects for update to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = 'coaches' and (storage.foldername(name))[2] = public.my_coach_id()::text);

-- ---------- starter data ----------
insert into public.settings (id, late_charge, reg_fee, academy, website) values (1, true, 0,
  '{"name":"Fauzan Academy","phone":"+960 991 1142","whatsapp":"9609911142","email":"fauzanacademy2020@gmail.com","address":"Maldives"}',
  '{"social":{"facebook":"https://www.facebook.com/FauzanAcademy"},"slogan":"Let''s bring the best in you","mission":"Expert coaching, a safe place to grow and a clear path to competitive success.","enrollment":true,"banner":""}')
on conflict (id) do nothing;
insert into public.programs (name, icon) values ('Football','ball'),('Handball','hb'),('Swimming','swim'),('Athletics','run'),('Wellness','well') on conflict (name) do nothing;

notify pgrst, 'reload schema';
