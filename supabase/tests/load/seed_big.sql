-- Load-test data: an academy about 8x a typical size, with 13 months of history
set session_replication_role = replica;   -- skip triggers (notifications, schedule generation) during bulk load
insert into auth.users(id,email) values ('00000000-0000-0000-0000-00000000ad01','admin@x.mv');
insert into profiles(id,role,full_name) values ('00000000-0000-0000-0000-00000000ad01','admin','Admin');
insert into auth.users(id,email) select ('10000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid, 'c'||g||'@x.mv' from generate_series(1,40) g;
insert into profiles(id,role,full_name) select ('10000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid,'coach','Coach '||g from generate_series(1,40) g;
insert into coaches(id,profile_id,name,phone) select ('11000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid, ('10000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid,'Coach '||g,'77'||lpad(g::text,5,'0') from generate_series(1,40) g;
insert into classes(id,program_id,name,coach_id,days,start_time,end_time,location,fee)
  select ('33000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid, (select id from programs order by name offset (g % 5) limit 1), 'Class '||g,
         ('11000000-0000-0000-0000-' || lpad((1 + g % 40)::text,12,'0'))::uuid, array[g%7,(g+2)%7,(g+4)%7], '16:00','17:30','Ground',50 from generate_series(1,80) g;
insert into auth.users(id,email) select ('20000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid, 'p'||g||'@x.mv' from generate_series(1,1600) g;
insert into profiles(id,role,full_name) select ('20000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid,'parent','Parent '||g from generate_series(1,1600) g;
insert into parents(id,profile_id,name,phone) select ('22000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid, ('20000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid,'Parent '||g,'79'||lpad(g::text,5,'0') from generate_series(1,1600) g;
insert into students(id,name,class_id,parent_id,dob,gender)
  select ('44000000-0000-0000-0000-' || lpad(g::text,12,'0'))::uuid,'Student '||g, ('33000000-0000-0000-0000-' || lpad((1 + g % 80)::text,12,'0'))::uuid,
         ('22000000-0000-0000-0000-' || lpad((1 + g % 1600)::text,12,'0'))::uuid, date '2014-01-01' + (g % 2000), case when g%2=0 then 'M' else 'F' end from generate_series(1,2000) g;
insert into sessions(class_id,date,start_time,end_time,location,rate,coach_id,status,submitted)
  select c.id, d::date, c.start_time, c.end_time, c.location, c.fee, c.coach_id, case when d::date < fa_today() then 'Completed' else 'Scheduled' end, d::date < fa_today()
  from classes c, generate_series(fa_today() - 400, fa_today() + 60, interval '1 day') d where extract(dow from d)::int = any(c.days) and c.name like 'Class %';
insert into attendance(session_id,student_id,status,marked_by)
  select s.id, st.id, (array['P','P','P','P','P','P','A','L'])[1 + (abs(hashtext(s.id::text||st.id::text)) % 8)], s.coach_id
  from sessions s join students st on st.class_id = s.class_id where s.date < fa_today();
insert into coach_attendance(session_id,coach_id,status,hours,approved) select id, coach_id, 'Present', 1.5, true from sessions where date < fa_today() and coach_id is not null;
insert into payments(parent_id,month,amount,method,reference,status,receipt_no)
  select p.id, to_char(fa_today() - (m*30), 'YYYY-MM'), 300, 'Bank transfer', 'BML'||g, case when m=0 and g%5=0 then 'Pending' else 'Verified' end, case when m=0 and g%5=0 then null else 'R-'||g||'-'||m end
  from (select id, row_number() over () g from parents) p, generate_series(0,12) m;
insert into transactions(type,date,amount,category,description) select case when g%3=0 then 'Expense' else 'Income' end, fa_today() - (g % 400), 100 + g%500, 'Training fees', 'Row '||g from generate_series(1,20000) g;
insert into notifications(recipient,text,kind,read,created_at) select ('20000000-0000-0000-0000-' || lpad((1 + g % 1600)::text,12,'0'))::uuid, 'Note '||g, 'info', g%3<>0, now() - (g % 400) * interval '1 day' from generate_series(1,150000) g;
insert into audit_log(actor, actor_name, action, at) select '00000000-0000-0000-0000-00000000ad01','Admin','Action '||g, now() - (g % 400) * interval '1 day' from generate_series(1,50000) g;
set session_replication_role = origin;
analyze;
select 'students', count(*) from students union all select 'sessions', count(*) from sessions union all select 'attendance', count(*) from attendance union all select 'payments', count(*) from payments union all select 'notifications', count(*) from notifications;
