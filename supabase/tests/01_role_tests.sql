-- Role-by-role tests for schema.sql (run on local Postgres after 00_supabase_stub.sql + schema.sql)
\set ON_ERROR_STOP 1
-- ===== setup as superuser =====
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000a1','admin@x.mv'),('00000000-0000-0000-0000-0000000000c1','coach1@x.mv'),
 ('00000000-0000-0000-0000-0000000000c2','coach2@x.mv'),('00000000-0000-0000-0000-0000000000b1','parent1@x.mv'),
 ('00000000-0000-0000-0000-0000000000b2','parent2@x.mv'),('00000000-0000-0000-0000-0000000000d1','stu1@x.mv');
insert into profiles(id,role,full_name) values
 ('00000000-0000-0000-0000-0000000000a1','admin','Admin'),('00000000-0000-0000-0000-0000000000c1','coach','Coach One'),
 ('00000000-0000-0000-0000-0000000000c2','coach','Coach Two'),('00000000-0000-0000-0000-0000000000b1','parent','Parent One'),
 ('00000000-0000-0000-0000-0000000000b2','parent','Parent Two'),('00000000-0000-0000-0000-0000000000d1','student','Kid One');
insert into coaches(id,profile_id,name) values ('11111111-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','Coach One'),('11111111-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000c2','Coach Two');
insert into parents(id,profile_id,name,phone) values ('22222222-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000b1','Parent One','+960 777 0001'),('22222222-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000b2','Parent Two','+960 777 0002');
-- every weekday so a session exists today
insert into classes(id,program_id,name,coach_id,days,start_time,end_time,location,fee,billing)
 select '33333333-0000-0000-0000-000000000001', id, 'Football U12','11111111-0000-0000-0000-000000000001','{0,1,2,3,4,5,6}','17:30','19:00','Ground',50,'session' from programs where name='Football';
insert into classes(id,program_id,name,coach_id,days,start_time,end_time,location,fee,billing)
 select '33333333-0000-0000-0000-000000000002', id, 'Handball U10','11111111-0000-0000-0000-000000000002','{1,3}','16:30','18:00','Court',40,'session' from programs where name='Handball';
insert into students(id,profile_id,name,class_id,parent_id,discount) values
 ('44444444-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000d1','Kid One','33333333-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000001',0),
 ('44444444-0000-0000-0000-000000000002',null,'Kid Two','33333333-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000002',10);
-- a past session (yesterday) for history
insert into sessions(id,class_id,date,start_time,end_time,location,rate,coach_id) values
 ('55555555-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001',fa_today()-1,'10:00','11:00','Ground',50,'11111111-0000-0000-0000-000000000001');
select 'sessions created by class trigger: ' || count(*) from sessions where class_id='33333333-0000-0000-0000-000000000001' and date>=fa_today();
select 'student code: ' || code from students where id='44444444-0000-0000-0000-000000000001';

create function pg_temp.as_user(u text, aal text default 'aal2') returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated','aal',aal)::text, false) $$;
create function pg_temp.check(ok boolean, label text) returns text language plpgsql as $$ begin if not ok then raise exception 'FAILED: %', label; end if; return 'ok  ' || label; end $$;

-- ===== anon: sees nothing but the public website =====
insert into site_items(kind,title,published) values ('event','Public cup',true),('event','Hidden draft',false);
set role anon; select set_config('request.jwt.claims','{}',false);
do $$ declare t text; begin foreach t in array array['students','parents','coaches','classes','programs','sessions','settings','site_items','payments','registrations','profiles','attendance','transactions'] loop
  begin execute 'select 1 from public.' || t || ' limit 1'; raise exception 'FAILED anon read %', t; exception when insufficient_privilege then null; end; end loop;
  raise notice 'ok  anon cannot read any table'; end $$;
do $$ begin insert into registrations(student_name,parent_name,phone) values ('x','y','1234567'); raise exception 'FAILED anon direct insert'; exception when insufficient_privilege then raise notice 'ok  anon cannot write registrations directly'; end $$;
do $$ begin perform submit_registration('{}'); raise exception 'FAILED anon validation'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  public RPC validates anonymous submissions (%)', sqlerrm; end $$;
select submit_registration('{"student_name":"Public RPC Kid","parent_name":"Public RPC Parent","phone":"7111111","program":"Football"}');
reset role;
select pg_temp.check(exists (select 1 from registrations where student_name = 'Public RPC Kid' and status = 'Pending'), 'anonymous registration RPC creates a pending row');
delete from registrations where student_name = 'Public RPC Kid';
set role anon;
select pg_temp.check((get_public_site()::text) not like '%coach_id%' and (get_public_site()::text) not like '%"fee"%' and (get_public_site()::text) not like '%phone\" : \"+%' and (get_public_site()::text) not like '%Hidden draft%', 'public site shows no coaches, fees or unpublished items');
select pg_temp.check(json_array_length(get_public_site()->'items') = 1 and (get_public_site()->'programs')::text like '%Football%', 'public site shows published items and program schedules');
reset role;

-- ===== registration RPC validation and rate limits =====
set role service_role;
select submit_registration('{"student_name":"New Kid","parent_name":"Parent One","phone":"+960-777-0001","program":"Football"}');
do $$ begin perform submit_registration('{"student_name":"A","parent_name":"B","phone":"12"}'); raise exception 'FAILED validation'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  bad applications rejected (%)', sqlerrm; end $$;
do $$ declare today date := (now() at time zone 'Indian/Maldives')::date; dob date; app jsonb; begin
  foreach dob in array array[today - interval '4 years', today - interval '18 years']::date[] loop
    app := jsonb_build_object('student_name','Age Boundary Kid','parent_name','Age Boundary Parent','phone','7000000','dob',dob);
    begin perform submit_registration(app);
      raise exception 'VALID_AGE_TEST';
    exception when raise_exception then if sqlerrm <> 'VALID_AGE_TEST' then raise; end if; end;
  end loop;
  foreach dob in array array[today - interval '3 years', today - interval '19 years']::date[] loop
    app := jsonb_build_object('student_name','Age Out Of Range','parent_name','Age Test Parent','phone','7000000','dob',dob);
    begin perform submit_registration(app); raise exception 'FAILED age validation';
    exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; end;
  end loop;
  raise notice 'ok  registration accepts ages 4 and 18 and rejects ages 3 and 19';
end $$;
do $$ declare i int; begin for i in 1..5 loop perform submit_registration('{"student_name":"Spam Kid","parent_name":"Spam Parent","phone":"7222222"}'); end loop;
  begin perform submit_registration('{"student_name":"Spam Kid","parent_name":"Spam Parent","phone":"7222222"}'); raise exception 'FAILED rate'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  rate limit stops repeated submissions (%)', sqlerrm; end; end $$;
reset role;
delete from registrations where student_name = 'Spam Kid';

-- ===== administrator password login =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'aal1');
select pg_temp.check((select count(*) from students) > 0, 'admin password login sees academy data');
select pg_temp.check(is_admin(), 'admin password login passes administrator role checks');
reset role;

-- ===== admin =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from notifications where kind='reg' and text like '%New Kid%') = 1, 'admin notified of registration');
select pg_temp.check((approve_registration((select id from registrations where student_name='New Kid'), '33333333-0000-0000-0000-000000000001')->>'parent_id') = '22222222-0000-0000-0000-000000000001', 'approval links existing parent by phone');
select pg_temp.check((select count(*) from students where parent_id='22222222-0000-0000-0000-000000000001') = 2, 'new student created under parent');
reset role;

-- ===== coach one: submit today's register =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from students) = 3, 'coach sees only their class students');
select pg_temp.check((select count(*) from parents) = 0, 'coach cannot read parents');
select pg_temp.check((select count(*) from coaches) = 1 and (select count(*) from classes) = 1, 'coach sees only themselves and their own class');
select submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()),
  (select jsonb_object_agg(id, case when name='Kid Two' then 'A' when name='New Kid' then 'L' else 'P' end) from students));
do $$ begin perform submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()), '{}'); raise exception 'FAILED double submit'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  coach cannot resubmit (%)', sqlerrm; end $$;
do $$ begin perform submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000002' and date>=fa_today() limit 1), '{}'); raise exception 'FAILED other coach'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  coach blocked from another coach''s class (%)', sqlerrm; end $$;
do $$ begin perform submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()+2), '{}'); raise exception 'FAILED future'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  future session blocked (%)', sqlerrm; end $$;
select pg_temp.check((select count(*) from coach_attendance where not approved) = 1, 'coach attendance created awaiting approval');
update students set discount = 50; select pg_temp.check((select count(*) from students where discount=50) = 0, 'coach cannot edit students');
reset role;

-- ===== parent one =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.check((select count(*) from students) = 2, 'parent sees only own children');
select pg_temp.check((select count(*) from coaches) = 1, 'parent sees only their children''s coach');
select pg_temp.check((select count(distinct class_id) from sessions) = 1, 'parent sees only their children''s class schedule');
select pg_temp.check((select count(*) from attendance) = 2, 'parent sees only own children''s attendance');
select pg_temp.check((select sum(net) from v_charges) = 100, 'charges: Present 50 + Late 50 (late charged by default)');
select pg_temp.check((select outstanding from v_family_balance) = 100, 'family balance 100');
select pg_temp.check((select count(*) from notifications) >= 3, 'parent got attendance + acceptance notifications');
insert into payments(parent_id,month,amount,reference,proof_path) values ('22222222-0000-0000-0000-000000000001',to_char(fa_today(),'YYYY-MM'),100,'BML1','22222222-0000-0000-0000-000000000001/slip.jpg');
do $$ begin insert into payments(parent_id,month,amount,status) values ('22222222-0000-0000-0000-000000000001','2026-01',5,'Verified'); raise exception 'FAILED self verify'; exception when insufficient_privilege then raise notice 'ok  parent cannot insert verified payment'; end $$;
do $$ begin insert into payments(parent_id,month,amount) values ('22222222-0000-0000-0000-000000000002','2026-01',5); raise exception 'FAILED other parent'; exception when insufficient_privilege then raise notice 'ok  parent cannot pay as another family'; end $$;
do $$ begin perform verify_payment((select id from payments limit 1), true); raise exception 'FAILED parent verify'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parent cannot verify'; end $$;
select pg_temp.check((select count(*) from transactions) = 0, 'parent cannot read finances');
reset role;

-- ===== parent two (10% discount, absent) =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check((select coalesce(sum(net),0) from v_charges) = 0, 'absent session not charged');
select pg_temp.check((select count(*) from notifications where kind='absent') = 1, 'absence notification sent');
select pg_temp.check((select count(*) from payments) = 0, 'cannot see other family payments');
reset role;

-- ===== student =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.check((select count(*) from students) = 1, 'student sees only self');
select pg_temp.check((select count(*) from attendance) = 1, 'student sees only own attendance');
do $$ begin perform submit_attendance((select id from sessions limit 1), '{}'); raise exception 'FAILED student marks'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  student cannot mark attendance'; end $$;
reset role;

-- ===== admin: verify, fee change, invoices, corrections, announcements =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select count(*) from notifications where text like 'Payment proof%') = 1, 'admin notified of slip');
select pg_temp.check(verify_payment((select id from payments where status='Pending'), true) like 'RCP-%', 'payment verified with receipt number');
select pg_temp.check((select count(*) from transactions where category='Training fees' and amount=100) = 1, 'income transaction recorded');
select pg_temp.check((select outstanding from v_family_balance where parent_id='22222222-0000-0000-0000-000000000001') = 0, 'balance cleared after verification');
select pg_temp.check(record_payment('22222222-0000-0000-0000-000000000002', '2026-10', 20, 'Cash', '') like 'RCP-%', 'cash payment recorded');
update classes set fee = 70 where id='33333333-0000-0000-0000-000000000001';
select pg_temp.check((select rate from sessions where id='55555555-0000-0000-0000-000000000001') = 50, 'past session keeps old rate');
select pg_temp.check((select min(rate) from sessions where class_id='33333333-0000-0000-0000-000000000001' and date>fa_today()) = 70, 'future sessions get new rate');
select pg_temp.check((select rate from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()) = 50, 'submitted session today keeps old rate');
select submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()), '{"44444444-0000-0000-0000-000000000002":"P"}');
select pg_temp.check((select count(*) from attendance where student_id='44444444-0000-0000-0000-000000000002') = 1, 'correction updates the same record (no duplicates)');
select pg_temp.check((select sum(net) from v_charges where parent_id='22222222-0000-0000-0000-000000000002') = 45, 'corrected to Present with 10% discount = 45');
update settings set late_charge = false;
select pg_temp.check((select sum(net) from v_charges where parent_id='22222222-0000-0000-0000-000000000001') = 50, 'late not charged when setting off');
update settings set late_charge = true;
select pg_temp.check(send_invoices(to_char(fa_today(),'YYYY-MM')) = 2, 'invoices sent to both families');
select pg_temp.check(send_announcement('parents','All parents','Holiday on Friday') = 2, 'announcement reached 2 parent accounts');
select set_coach_attendance(id, 'Late') from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today();
select pg_temp.check((select approved and status='Late' from coach_attendance limit 1), 'admin approved coach attendance as Late');
select cancel_session((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()+1), 'Rain');
select pg_temp.check((select status from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()+1) = 'Cancelled', 'session cancelled');
update classes set days='{1}' where id='33333333-0000-0000-0000-000000000001';
select pg_temp.check((select count(*) from sessions where class_id='33333333-0000-0000-0000-000000000001' and date>fa_today() and extract(dow from date)<>1 and status<>'Cancelled') = 0, 'changing training days reschedules future sessions');
select pg_temp.check((select count(*) from audit_log) > 8, 'audit log recording changes');
select pg_temp.check(extend_schedules(2) >= 0, 'extend schedules runs');
reset role;
-- ===== profile photos =====
update coaches set photo_path = case id
  when '11111111-0000-0000-0000-000000000001' then 'coaches/11111111-0000-0000-0000-000000000001/c.jpg'
  else 'coaches/11111111-0000-0000-0000-000000000002/d.jpg' end;
insert into site_items(kind, title, coach_id, published) values
  ('coach', 'Coach One', '11111111-0000-0000-0000-000000000001', true),
  ('coach', 'Coach Two', '11111111-0000-0000-0000-000000000002', false);
insert into storage.objects(bucket_id,name) values ('photos','44444444-0000-0000-0000-000000000001/a.jpg'),('photos','44444444-0000-0000-0000-000000000002/b.jpg'),
  ('photos','coaches/11111111-0000-0000-0000-000000000001/c.jpg'),('photos','coaches/11111111-0000-0000-0000-000000000002/d.jpg'),('photos','coaches/not-a-uuid/x.jpg');
set role anon; select set_config('request.jwt.claims','{}',false);
select pg_temp.check(has_function_privilege('anon', 'public.public_coach_photo_visible(text)', 'EXECUTE'), 'anon can evaluate public coach-photo policy');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'photos') = 1 and exists (select 1 from storage.objects where bucket_id = 'photos' and name = 'coaches/11111111-0000-0000-0000-000000000001/c.jpg'), 'public website can read only published coach profile photos');
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.check((select count(*) from storage.objects where bucket_id='photos') = 2, 'parent sees only own child''s photo and that child''s coach photo (bad paths ignored safely)');
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
insert into storage.objects(bucket_id,name) values ('photos','coaches/11111111-0000-0000-0000-000000000001/new.jpg');
do $$ begin insert into storage.objects(bucket_id,name) values ('photos','coaches/11111111-0000-0000-0000-000000000002/evil.jpg'); raise exception 'FAILED coach upload other'; exception when insufficient_privilege then raise notice 'ok  coach cannot upload into another coach''s photo folder'; end $$;
select set_my_photo('coaches/11111111-0000-0000-0000-000000000001/new.jpg');
do $$ begin perform set_my_photo('coaches/11111111-0000-0000-0000-000000000002/evil.jpg'); raise exception 'FAILED set other photo'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  coach cannot point their photo at someone else''s file'; end $$;
reset role;
select pg_temp.check((select photo_path from coaches where id='11111111-0000-0000-0000-000000000001') like '%new.jpg', 'coach updated own profile photo');
-- ===== SMS =====
select pg_temp.check(fa_phone('777 1234') = '+9607771234' and fa_phone('+960-777-1234') = '+9607771234' and fa_phone('00960 7771234') = '+9607771234' and fa_phone('12') is null, 'phone numbers normalised to +960');
truncate sms_queue;
-- SMS off: nothing queued
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select fee_count from (select send_fee_reminders('manual') fee_count) x;
select pg_temp.check((select count(*) from sms_queue) = 0, 'SMS switched off: nothing is queued');
reset role;
update settings set sms = '{"enabled":true,"events":{"announcement":true},"quiet_start":"23:59","quiet_end":"00:00","monthly_limit":1000,"admin_phones":"7000001, 7000002","footer":"Info 7000000"}';
update parents set phone = '+960 777 0001' where id = '22222222-0000-0000-0000-000000000001';
update parents set phone = '+960 777 0002' where id = '22222222-0000-0000-0000-000000000002';
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(send_fee_reminders('start') >= 1, 'fee reminders sent to families who owe');
select pg_temp.check((select count(*) from sms_queue where event = 'fee_reminder') = (select count(*) from v_family_balance where outstanding > 0), 'one fee SMS per family with a balance, none to paid-up families');
select send_fee_reminders('start');
select pg_temp.check((select count(*) from sms_queue where event = 'fee_reminder') = (select count(*) from v_family_balance where outstanding > 0), 'same month reminder is never sent twice');
select pg_temp.check((select body from sms_queue where event = 'fee_reminder' limit 1) like 'Fauzan Academy: Your training fee balance is MVR %Info 7000000', 'fee SMS text with amount and footer');
select cancel_session((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1), 'Heavy rain');
select pg_temp.check((select count(*) from sms_queue where event = 'cancel') = (select count(distinct parent_id) from students where class_id='33333333-0000-0000-0000-000000000001' and status='Active'), 'cancellation: one SMS per family in the class');
select send_announcement('parents','All parents','Sports day on Friday', true);
select pg_temp.check((select count(*) from sms_queue where event='announcement') = 2, 'announcement by SMS reaches each family once');
select send_announcement('parents','All parents','No SMS please');
select pg_temp.check((select count(*) from sms_queue where body like '%No SMS please%') = 0, 'announcement without the SMS option sends no SMS');
reset role;
-- parent opt-out
insert into notification_prefs(profile_id, sms) values ('00000000-0000-0000-0000-0000000000b2', false) on conflict (profile_id) do update set sms = false;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select send_announcement('parents','All parents','Opt-out check', true);
select pg_temp.check((select count(*) from sms_queue where body like '%Opt-out check%') = 1, 'parent who switched SMS off gets no SMS');
-- quiet hours: everything waits until morning
reset role; update settings set sms = jsonb_set(sms, '{quiet_start}', '"00:00"') || '{"quiet_end":"23:59"}';
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select send_announcement('parents','All parents','Quiet test', true);
select pg_temp.check((select bool_and(send_after > now()) from sms_queue where body like '%Quiet test%'), 'messages during quiet hours wait until morning');
reset role; update settings set sms = sms || '{"quiet_start":"23:59","quiet_end":"00:00","events":{"announcement":false}}';
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select send_announcement('parents','All parents','Event off', true);
select pg_temp.check((select count(*) from sms_queue where body like '%Event off%') = 0, 'switching an event off stops its SMS');
reset role; update settings set sms = sms || '{"events":{}}';
-- coach marks absent -> parent SMS once
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()), '{"44444444-0000-0000-0000-000000000001":"A"}');
select pg_temp.check((select count(*) from sms_queue where event = 'absent') = 1 and (select body from sms_queue where event='absent') like '%Kid One was absent%', 'absence SMS to the parent');
select submit_attendance((select id from sessions where class_id='33333333-0000-0000-0000-000000000001' and date=fa_today()), '{"44444444-0000-0000-0000-000000000001":"A"}');
select pg_temp.check((select count(*) from sms_queue where event = 'absent') = 1, 'no repeat absence SMS when the register is saved again');
-- schedule change, slip rejected, registration approved, new registration to admin phones
update classes set start_time = '18:00' where id='33333333-0000-0000-0000-000000000001';
select pg_temp.check((select count(*) from sms_queue where event = 'schedule') >= 1 and (select body from sms_queue where event='schedule' limit 1) like '%New schedule for Football U12: Mon 18:00%', 'schedule change SMS with new days, time and place');
reset role;
insert into payments(parent_id, month, amount, reference, status) values ('22222222-0000-0000-0000-000000000001', '2026-11', 50, 'BMLX', 'Pending');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select verify_payment((select id from payments where reference='BMLX'), false);
select pg_temp.check((select count(*) from sms_queue where event='slip_rejected') = 1, 'rejected slip SMS');
reset role;
set role service_role; select submit_registration('{"student_name":"Sms Kid","parent_name":"New Parent","phone":"7999999","program":"Football"}'); reset role;
select pg_temp.check((select count(*) from sms_queue where event='new_registration') = 2, 'new registration SMS to both academy phones');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select approve_registration((select id from registrations where student_name='Sms Kid'), '33333333-0000-0000-0000-000000000001');
select pg_temp.check((select phone from sms_queue where event='approved') = '+9607999999', 'acceptance SMS to the new parent''s phone');
reset role;
-- security: only admins see the queue; only the sender function can take messages
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.check((select count(*) from sms_queue) = 0, 'parents cannot read the SMS log');
do $$ begin perform claim_sms(5); raise exception 'FAILED claim'; exception when insufficient_privilege then raise notice 'ok  only the sender function can take messages to send'; end $$;
do $$ begin perform queue_sms('7777777','test','spam'); raise exception 'FAILED queue'; exception when insufficient_privilege then raise notice 'ok  users cannot queue their own SMS'; end $$;
reset role;
-- sender: claim, success, failure with retry
set role service_role;
select pg_temp.check((select count(*) from claim_sms(500)) >= 5, 'sender takes due messages');
select finish_sms((select id from sms_queue where event='absent'), true, 'msg-1');
select finish_sms((select id from sms_queue where event='slip_rejected'), false, null, 'network');
reset role;
select pg_temp.check((select status from sms_queue where event='absent') = 'sent' and (select status from sms_queue where event='slip_rejected') = 'queued', 'sent marked; failed one is retried later');
update sms_queue set attempts = 3, status = 'sending' where event='slip_rejected'; set role service_role; select finish_sms((select id from sms_queue where event='slip_rejected'), false, null, 'gave up'); reset role;
select pg_temp.check((select status from sms_queue where event='slip_rejected') = 'failed', 'after 3 tries a message is marked failed');
-- monthly cap
update settings set sms = sms || '{"monthly_limit":1}';
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select send_announcement('parents','All parents','Over the cap', true);
select pg_temp.check((select bool_and(status = 'skipped') from sms_queue where body like '%Over the cap%'), 'monthly SMS cap stops sending (and logs why)');
select pg_temp.check(test_sms('7123456') = '+9607123456', 'admin test SMS queued');
reset role;
select pg_temp.check(daily_jobs() is not null, 'daily job runs');

-- SMS settings stay private to administrators and are cleaned on save
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform sms from settings; raise exception 'FAILED read sms'; exception when insufficient_privilege then raise notice 'ok  parents cannot read SMS settings (office phone numbers)'; end $$;
select pg_temp.check((select academy is not null from settings), 'parents still read the academy details');
do $$ begin perform get_sms_settings(); raise exception 'FAILED get sms'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot open SMS settings'; end $$;
do $$ begin perform save_sms_settings('{"enabled":false}'); raise exception 'FAILED save sms'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot change SMS settings'; end $$;
do $$ begin update settings set sms = '{}' where id = 1; raise exception 'FAILED write sms'; exception when insufficient_privilege then raise notice 'ok  parents cannot write the SMS column directly'; end $$;
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((save_sms_settings('{"enabled":true,"quiet_start":"99:00","admin_phones":"777 1234, junk, +960 7654321","monthly_limit":"abc","reminder_start_day":"45","footer":"x","events":{"cancel":false}}')->>'quiet_start') = '21:00', 'bad quiet time replaced with default');
select pg_temp.check((get_sms_settings()->>'admin_phones') = '+9607771234,+9607654321' and (get_sms_settings()->>'monthly_limit')::int = 1000 and (get_sms_settings()->>'reminder_start_day')::int = 28 and (get_sms_settings()->'events'->>'cancel') = 'false' and (get_sms_settings()->'events'->>'absent') = 'true', 'SMS settings cleaned and saved');
update settings set academy = academy || '{"phone":"7000000"}' where id = 1;
select pg_temp.check((select academy->>'phone' from settings) = '7000000', 'admin still edits academy details');
reset role;

-- Facebook photo sync
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform fb from settings; raise exception 'FAILED read fb'; exception when insufficient_privilege then raise notice 'ok  parents cannot read Facebook sync settings'; end $$;
do $$ begin perform save_fb_settings('{"enabled":true}'); raise exception 'FAILED save fb'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot change Facebook sync'; end $$;
do $$ begin perform 1 from fb_ignored; if found then raise exception 'FAILED'; end if; raise notice 'ok  parents see no Facebook sync records'; end $$;
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select save_fb_settings('{"enabled":true,"album":"12345; drop table x","approve":"false"}');
select pg_temp.check((get_fb_settings()->>'album') = '' and (get_fb_settings()->>'approve') = 'false', 'Facebook album id must be digits only');
select save_fb_settings('{"enabled":true,"album":"900123","album_name":"Training"}');
select pg_temp.check((get_fb_settings()->>'album') = '900123' and (get_fb_settings()->>'approve') = 'true', 'Facebook settings saved, approval on by default');
reset role;
insert into site_items (kind, title, image_path, fb_id, published) values ('gallery', 'From Facebook', 'gallery/fb-777.jpg', '777', false);
select pg_temp.check(not exists (select 1 from json_array_elements((get_public_site()->'items')::json) x where x->>'title' = 'From Facebook'), 'photos waiting for approval stay off the website');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
update site_items set published = true where fb_id = '777';
reset role;
select pg_temp.check(exists (select 1 from json_array_elements((get_public_site()->'items')::json) x where x->>'title' = 'From Facebook'), 'approved Facebook photo appears on the website');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
delete from site_items where fb_id = '777';
reset role;
select pg_temp.check(exists (select 1 from fb_ignored where fb_id = '777'), 'deleted Facebook photo is never imported again');

-- Website settings are cleaned before saving
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform save_website('{"slogan":"x"}'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot change the website'; end $$;
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
do $$ begin update settings set website = '{}' where id = 1; raise exception 'FAILED'; exception when insufficient_privilege then raise notice 'ok  website settings cannot bypass the cleaning'; end $$;
select save_website('{"slogan":"Be great","theme":"red;}body{display:none","order":["gallery","gallery","x","about"],"sections":{"feed":false},"social":{"facebook":"https://www.facebook.com/fauzanacademy","instagram":"javascript:alert(1)","tiktok":"https://evil.com/tiktok.com"},"map":"https://google.evil.com/maps","gallery_speed":"99","banner":"Old news","banner_until":"2020-01-01"}');
reset role;
select pg_temp.check((select website->>'theme' from settings) = '#a10c2f', 'bad theme colour replaced');
select pg_temp.check((select website->'order'->>0 from settings) = 'gallery' and (select website->'order'->>1 from settings) = 'about' and (select jsonb_array_length(website->'order') from settings) = 8, 'section order cleaned');
select pg_temp.check((select website->'social'->>'facebook' from settings) like 'https://www.facebook.com/%' and (select website->'social'->>'instagram' from settings) = '' and (select website->'social'->>'tiktok' from settings) = '' and (select website->>'map' from settings) = '', 'only real social and map links kept');
select pg_temp.check((select (website->>'gallery_speed')::int from settings) = 15 and (select website->'sections'->>'feed' from settings) = 'false', 'speed limited, hidden section kept');
select pg_temp.check((get_public_site()->'website'->>'banner') = '' and (get_public_site()->'website'->>'slogan') = 'Be great', 'expired banner hidden on the public site');
select save_website('{"copy":{"about_title":"Our story","about_body":"Written in Website settings"},"values":"Focus · Respect"}');
select pg_temp.check((get_public_site()->'website'->'copy'->>'about_title') = 'Our story' and (get_public_site()->'website'->>'values') = 'Focus · Respect', 'homepage copy comes from saved website settings');
insert into public.programs (name, icon, website_description, website_age_range, website_features)
values ('Website content test', 'ball', 'From the programs table', '7–12 years', array['Basics','Team play']);
select pg_temp.check(exists (select 1 from json_array_elements((get_public_site()->'programs')::json) p where p->>'name' = 'Website content test' and p->>'description' = 'From the programs table' and p->>'age_range' = '7–12 years'), 'public programs use database content');
update public.programs set website_visible = false where name = 'Website content test';
select pg_temp.check(not exists (select 1 from json_array_elements((get_public_site()->'programs')::json) p where p->>'name' = 'Website content test'), 'hidden programs are omitted from the public website');
delete from public.programs where name = 'Website content test';
insert into public.site_items (kind, title, body, published) values ('value', 'Website value test', 'From site items', true);
select pg_temp.check(exists (select 1 from json_array_elements((get_public_site()->'items')::json) i where i->>'kind' = 'value' and i->>'title' = 'Website value test'), 'website values use published database content');
update public.site_items set published = false where title = 'Website value test';
select pg_temp.check(not exists (select 1 from json_array_elements((get_public_site()->'items')::json) i where i->>'title' = 'Website value test'), 'hidden website content is omitted');
delete from public.site_items where title = 'Website value test';
select pg_temp.check(
  exists (select 1 from json_array_elements((get_public_site()->'items')::json) i where i->>'kind' = 'coach' and i->>'title' = 'Coach One' and i->>'photo_path' = 'coaches/11111111-0000-0000-0000-000000000001/new.jpg')
  and not exists (select 1 from json_array_elements((get_public_site()->'items')::json) i where i->>'title' = 'Coach Two'),
  'public site includes profile photos for published coaches only');

-- Coaches can add photos of children in their own classes only
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select set_student_photo('44444444-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001/photo-1733200000000.jpg');
reset role;
select pg_temp.check((select photo_path from students where id = '44444444-0000-0000-0000-000000000001') like '%/photo-1733200000000.jpg', 'coach set a photo for a child in their class');
select pg_temp.check(exists (select 1 from notifications where recipient = '00000000-0000-0000-0000-0000000000b1' and text like 'A coach added a new profile photo%'), 'parent told about the new photo');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
do $$ begin perform set_student_photo('44444444-0000-0000-0000-000000000001', '../coaches/x/photo-1.jpg'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  odd photo paths refused'; end $$;
select pg_temp.check(coach_teaches('44444444-0000-0000-0000-000000000002') and not coach_teaches('coaches') and not coach_teaches(null), 'storage rule: coach may upload only into own students folders');
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
do $$ begin perform set_student_photo('44444444-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001/photo-1733200000001.jpg'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  coach cannot change photos of other coaches children'; end $$;
select pg_temp.check(not coach_teaches('44444444-0000-0000-0000-000000000001'), 'other coach has no upload right for that child');
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform set_student_photo('44444444-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001/photo-1733200000002.jpg'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot use the coach photo tool'; end $$;
reset role;

-- Nightly housekeeping removes only old, disposable data
insert into notifications(recipient, text, read, created_at) values ('00000000-0000-0000-0000-0000000000b1', 'old read note', true, now() - interval '200 days'), ('00000000-0000-0000-0000-0000000000b1', 'recent note', true, now() - interval '5 days');
insert into registration_attempts(ip, at) values ('1.2.3.4', now() - interval '10 days');
select set_config('request.jwt.claims', '{}', false);
select daily_jobs();
select pg_temp.check(not exists (select 1 from notifications where text = 'old read note') and exists (select 1 from notifications where text = 'recent note') and not exists (select 1 from registration_attempts where at < now() - interval '7 days'), 'housekeeping clears old notes and legacy registration-attempt records only');
select pg_temp.check((select count(*) from payments) > 0 and (select count(*) from attendance) > 0, 'money and attendance records are kept');

-- ===== Monthly fee classes: MVR 200 a month; cancelled sessions and waived absences come off =====
insert into classes(id,program_id,name,coach_id,days,start_time,end_time,location,fee,billing)
 select '33333333-0000-0000-0000-0000000000a1', id, 'Swim Squad','11111111-0000-0000-0000-000000000002','{}','07:00','08:00','Pool',200,'monthly' from programs where name='Swimming';
insert into students(id,name,class_id,parent_id,discount,joined) values
 ('44444444-0000-0000-0000-0000000000a1','Kid Three','33333333-0000-0000-0000-0000000000a1','22222222-0000-0000-0000-000000000002',0, (date_trunc('month', fa_today()) - interval '2 months')::date);
-- last month: 5 sessions (share MVR 40 each): present, absent (sick), absent (no reason), cancelled by academy, not marked
insert into sessions(id,class_id,date,start_time,end_time,location,rate,coach_id,status,submitted) select x.id::uuid, '33333333-0000-0000-0000-0000000000a1', (date_trunc('month', fa_today()) - interval '1 month')::date + x.d, '07:00','08:00','Pool',200,'11111111-0000-0000-0000-000000000002', x.st, x.sub
  from (values ('66666666-0000-0000-0000-000000000001',0,'Completed',true),('66666666-0000-0000-0000-000000000002',2,'Completed',true),('66666666-0000-0000-0000-000000000003',4,'Completed',true),('66666666-0000-0000-0000-000000000004',6,'Cancelled',false),('66666666-0000-0000-0000-000000000005',8,'Scheduled',false)) x(id,d,st,sub);
insert into attendance(session_id,student_id,status,reason) values ('66666666-0000-0000-0000-000000000001','44444444-0000-0000-0000-0000000000a1','P',null),
 ('66666666-0000-0000-0000-000000000002','44444444-0000-0000-0000-0000000000a1','A','Sick'),('66666666-0000-0000-0000-000000000003','44444444-0000-0000-0000-0000000000a1','A','No reason given');
select pg_temp.check((select gross from v_monthly_fees where student_id = '44444444-0000-0000-0000-0000000000a1' and month = to_char(fa_today() - interval '1 month', 'YYYY-MM')) = 160, 'monthly fee: 200 less the cancelled session = 160 (absences charged until reviewed)');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
do $$ begin perform review_absence('66666666-0000-0000-0000-000000000002','44444444-0000-0000-0000-0000000000a1', false); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  coaches cannot waive absence charges'; end $$;
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select review_absence('66666666-0000-0000-0000-000000000002','44444444-0000-0000-0000-0000000000a1', false);
select review_absence('66666666-0000-0000-0000-000000000003','44444444-0000-0000-0000-0000000000a1', true);
reset role;
select pg_temp.check((select gross from v_monthly_fees where student_id = '44444444-0000-0000-0000-0000000000a1' and month = to_char(fa_today() - interval '1 month', 'YYYY-MM')) = 120, 'admin waived the sick day: fee drops to 120');
select pg_temp.check(exists (select 1 from notifications where recipient = '00000000-0000-0000-0000-0000000000b2' and text like '%will not be charged%'), 'parent told the absence is not charged');
select pg_temp.check((select net from v_charges where student_id = '44444444-0000-0000-0000-0000000000a1' and status = 'M' and month = to_char(fa_today() - interval '1 month', 'YYYY-MM')) = 120, 'monthly line flows into the family bill');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.check(not exists (select 1 from v_monthly_fees where student_id = '44444444-0000-0000-0000-0000000000a1'), 'parents cannot see other families monthly fees');
reset role;
-- a child joining mid-month only pays for sessions after joining
insert into students(id,name,class_id,parent_id,discount,joined) values ('44444444-0000-0000-0000-0000000000a2','Kid Four','33333333-0000-0000-0000-0000000000a1','22222222-0000-0000-0000-000000000002',0, (date_trunc('month', fa_today()) - interval '1 month')::date + 7);
select pg_temp.check((select gross from v_monthly_fees where student_id = '44444444-0000-0000-0000-0000000000a2' and month = to_char(fa_today() - interval '1 month', 'YYYY-MM')) = 40, 'joined mid-month: pays only the sessions after joining');

-- ===== Absence reasons on the register and parent absence notices =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select report_absence((select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1), '44444444-0000-0000-0000-000000000001', 'Sick', 'Fever since last night');
do $$ begin perform report_absence((select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date offset 1 limit 1), '44444444-0000-0000-0000-000000000001', 'Holiday party'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  absence reason must come from the list'; end $$;
do $$ begin perform report_absence((select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date offset 1 limit 1), '44444444-0000-0000-0000-000000000002', 'Sick'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot report absences for other families'; end $$;
do $$ begin perform report_absence('55555555-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001', 'Sick'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  cannot report absence for a past session'; end $$;
reset role;
select pg_temp.check(exists (select 1 from notifications where recipient = '00000000-0000-0000-0000-0000000000c1' and text like 'Kid One will miss%Sick'), 'coach told about the reported absence');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from absence_notices) = 1, 'coach sees the notice for their student');
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check((select count(*) from absence_notices) = 0, 'other parents cannot see the notice');
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select submit_attendance((select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1), '{"44444444-0000-0000-0000-000000000001":"A","44444444-0000-0000-0000-000000000002":{"s":"A","r":"Injury","n":"Sprained ankle"}}');
reset role;
select pg_temp.check((select reason || ' / ' || note from attendance a where a.session_id = (select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1) and a.student_id = '44444444-0000-0000-0000-000000000001') = 'Sick / Fever since last night', 'register uses the parent''s reported reason');
select pg_temp.check((select reason from attendance a where a.session_id = (select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1) and a.student_id = '44444444-0000-0000-0000-000000000002') = 'Injury', 'coach picked reason saved');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select submit_attendance((select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1), '{"44444444-0000-0000-0000-000000000002":{"s":"A","r":"<script>"}}');
reset role;
select pg_temp.check((select reason from attendance a where a.session_id = (select id from sessions where class_id = '33333333-0000-0000-0000-000000000001' and date > fa_today() and status <> 'Cancelled' order by date limit 1) and a.student_id = '44444444-0000-0000-0000-000000000002') = 'No reason given', 'made-up reasons are not stored');

-- ===== Removing people =====
-- a parent may never close someone else's login
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform fa_close_login('00000000-0000-0000-0000-0000000000c2'); raise exception 'FAILED'; exception when insufficient_privilege then raise notice 'ok  nobody can call the internal close-login helper'; end $$;
do $$ begin perform remove_person('coach', '11111111-0000-0000-0000-000000000002'); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot remove people'; end $$;
reset role;
select pg_temp.check(exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000000c2'), 'coach login untouched');
-- preview says what will happen, without changing anything
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((remove_person('student', '44444444-0000-0000-0000-000000000001', true)->>'action') = 'archive', 'student with attendance would be archived');
select pg_temp.check((remove_person('student', '44444444-0000-0000-0000-0000000000a2', true)->>'action') = 'delete', 'student never marked on a register would be deleted');
reset role;
insert into students(id,name,class_id,parent_id) values ('44444444-0000-0000-0000-0000000000f1','Added By Mistake','33333333-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000001');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((remove_person('student', '44444444-0000-0000-0000-0000000000f1', true)->>'action') = 'delete', 'student without history would be deleted');
select remove_person('student', '44444444-0000-0000-0000-0000000000f1');
select remove_person('student', '44444444-0000-0000-0000-000000000001');
reset role;
select pg_temp.check(not exists (select 1 from students where id = '44444444-0000-0000-0000-0000000000f1'), 'student without history deleted');
select pg_temp.check((select status from students where id = '44444444-0000-0000-0000-000000000001') = 'Archived' and exists (select 1 from attendance where student_id = '44444444-0000-0000-0000-000000000001'), 'student with history archived, attendance kept');
-- coach with history: archived, login closed, classes unassigned
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select remove_person('coach', '11111111-0000-0000-0000-000000000002');
reset role;
select pg_temp.check((select status from coaches where id = '11111111-0000-0000-0000-000000000002') = 'Archived', 'coach archived');
select pg_temp.check(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000000c2') and not exists (select 1 from profiles where id = '00000000-0000-0000-0000-0000000000c2'), 'coach login closed immediately');
select pg_temp.check(not exists (select 1 from classes where coach_id = '11111111-0000-0000-0000-000000000002'), 'coach removed from classes');
-- parent with payments: archived together with children; balances kept
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check(jsonb_array_length(remove_person('parent', '22222222-0000-0000-0000-000000000002', true)->'children') >= 1, 'preview lists the children affected');
select remove_person('parent', '22222222-0000-0000-0000-000000000002');
reset role;
select pg_temp.check((select status from parents where id = '22222222-0000-0000-0000-000000000002') = 'Archived' and not exists (select 1 from students where parent_id = '22222222-0000-0000-0000-000000000002' and status <> 'Archived'), 'parent and children archived');
select pg_temp.check(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000000b2'), 'parent login closed');
select pg_temp.check(exists (select 1 from payments where parent_id = '22222222-0000-0000-0000-000000000002'), 'payments kept for the records');
-- restore
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select restore_person('coach', '11111111-0000-0000-0000-000000000002');
reset role;
select pg_temp.check((select status from coaches where id = '11111111-0000-0000-0000-000000000002') = 'Active', 'archived coach restored');
-- an admin can never be removed this way
select pg_temp.check(exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000000a1'), 'admin login untouched');

-- ===== Importing students and parents from a spreadsheet =====
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
do $$ begin perform import_people('[{"student":"X","parent":"Y","phone":"7000000"}]', false); raise exception 'FAILED'; exception when raise_exception then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  parents cannot import people'; end $$;
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select (r->>'students')::int = 4 and (r->>'new_parents')::int = 3 and jsonb_array_length(r->'errors') = 3 from (select import_people('[
  {"row":2,"student":"Imp Sibling One","dob":"2015-03-01","gender":"Male","class":"33333333-0000-0000-0000-000000000001","parent":"Imp Mother","phone":"739 1001","email":"mum@example.com"},
  {"row":3,"student":"Imp Sibling Two","gender":"girl","parent":"Imp Mother","phone":"+9607391001","discount":"10%"},
  {"row":4,"student":"Imp Only Child","parent":"Imp Father","phone":"7391002","class":"not-a-class"},
  {"row":5,"student":"Imp No Phone","parent":"Imp Grandma"},
  {"row":6,"student":"","parent":"Nobody","phone":"7391003"},
  {"row":7,"student":"Bad Phone","parent":"P","phone":"12"},
  {"row":8,"student":"Bad Date","parent":"P","phone":"7391004","dob":"31/31/2020"}]', true) r) z), 'preview: 4 students, 3 new families, 3 problem rows');
select pg_temp.check(not exists (select 1 from students where name like 'Imp %'), 'preview saves nothing');
select import_people('[
  {"row":2,"student":"Imp Sibling One","dob":"2015-03-01","gender":"Male","class":"33333333-0000-0000-0000-000000000001","parent":"Imp Mother","phone":"739 1001","email":"mum@example.com"},
  {"row":3,"student":"Imp Sibling Two","gender":"girl","parent":"Imp Mother","phone":"+9607391001","discount":"10%"},
  {"row":4,"student":"Imp Only Child","parent":"Imp Father","phone":"7391002","class":"not-a-class"}]', false);
reset role;
select pg_temp.check((select count(distinct parent_id) from students where name like 'Imp Sibling%') = 1 and (select count(*) from parents where name = 'Imp Mother') = 1, 'siblings share one parent');
select pg_temp.check((select gender || '/' || discount::int from students where name = 'Imp Sibling Two') = 'F/10' and (select class_id is null from students where name = 'Imp Only Child'), 'gender, discount and unknown class handled');
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select (r->>'students')::int = 1 and jsonb_array_length(r->'skipped') = 1 and (r->>'existing_parents')::int = 1 from (select import_people('[{"row":2,"student":"Imp Sibling One","parent":"Imp Mother","phone":"7391001"},{"row":3,"student":"Imp Sibling Three","parent":"Imp Mother","phone":"7391001"}]', false) r) z), 're-import skips existing child, adds new sibling to the same parent');
reset role;
select pg_temp.check((select count(*) from parents where name = 'Imp Mother') = 1 and (select count(*) from students where name like 'Imp Sibling%') = 3, 'no duplicate parents or students');

select 'ALL TESTS PASSED';
