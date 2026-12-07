\timing on
\o /dev/null
create function pg_temp.as_user(u text, aal text default 'aal2') returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated','aal',aal)::text, false) $$;
\echo ===== ADMIN
set role authenticated; select pg_temp.as_user('00000000-0000-0000-0000-00000000ad01');
\echo students
select * from students order by name;
\echo sessions 470 days
select * from sessions where date between fa_today()-400 and fa_today()+70 order by date, id;
\echo attendance 400 days
select a.session_id,a.student_id,a.status,a.marked_by,s.date from attendance a join sessions s on s.id=a.session_id where s.date >= fa_today()-400 order by a.session_id, a.student_id;
\echo coach_attendance
select * from coach_attendance order by id;
\echo payments
select * from payments order by created_at desc;
\echo family balances
select * from v_family_balance order by parent_id;
\echo notifications 150
select * from notifications order by created_at desc limit 150;
\echo audit 400
select * from audit_log order by at desc limit 400;
\echo get_public_site
select get_public_site();
reset role;
\echo ===== COACH
set role authenticated; select pg_temp.as_user('10000000-0000-0000-0000-000000000001');
\echo students (coach)
select * from students order by name;
\echo attendance (coach)
select a.session_id,a.student_id,a.status,s.date from attendance a join sessions s on s.id=a.session_id where s.date >= fa_today()-400;
\echo notifications (coach)
select * from notifications order by created_at desc limit 150;
reset role;
\echo ===== PARENT
set role authenticated; select pg_temp.as_user('20000000-0000-0000-0000-000000000001');
\echo students (parent)
select * from students order by name;
\echo sessions (parent)
select * from sessions where date between fa_today()-400 and fa_today()+70 and class_id in (select class_id from students);
\echo attendance (parent)
select a.session_id,a.student_id,a.status,s.date from attendance a join sessions s on s.id=a.session_id where s.date >= fa_today()-400;
\echo payments (parent)
select * from payments order by created_at desc;
\echo balance (parent)
select * from v_family_balance;
\echo notifications (parent)
select * from notifications order by created_at desc limit 150;
reset role;
