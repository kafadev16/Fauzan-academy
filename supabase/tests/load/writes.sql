\timing on
create function pg_temp.as_user(u text, aal text default 'aal2') returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated','aal',aal)::text, false) $$;
update settings set sms = jsonb_set(coalesce(sms,'{}'), '{enabled}', 'true') where id = 1;
\echo === coach submits a register for 25 children
set role authenticated; select pg_temp.as_user('10000000-0000-0000-0000-000000000002');
\o /dev/null
select submit_attendance(s.id, (select jsonb_object_agg(st.id, case when st.name like '%7' then 'A' else 'P' end) from students st where st.class_id = s.class_id))
  from sessions s join classes c on c.id = s.class_id where c.coach_id = '11000000-0000-0000-0000-000000000002' and s.date = fa_today() limit 1;
\o
reset role;
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-00000000ad01');
\o /dev/null
\echo === admin: fee reminders to all families
select send_fee_reminders('manual');
\echo === admin: monthly invoices to all families
select send_invoices(to_char(fa_today(),'YYYY-MM'));
\echo === admin: announcement with SMS to everyone
select send_announcement('all','Everyone','Sports day on Saturday', true);
\echo === admin: generate 8 weeks of sessions for 80 classes
select extend_schedules(8);
\echo === admin: month report totals
select * from v_month_billed;
\o
reset role;
\echo === nightly job
\o /dev/null
select daily_jobs();
\o
select count(*) as sms_queued from sms_queue;
