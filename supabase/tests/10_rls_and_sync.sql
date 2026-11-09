-- Run after 00_supabase_stub.sql and the migrations. Raises on failure.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

-- Act as user A
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

insert into public.life_areas (id, user_id, name, color, icon, cover)
values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Health', '#7FD1AE', 'barbell-outline', 'mountains');
insert into public.goals (id, user_id, area_id, title, type, start_date)
values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'Walk', 'quantitative', '2026-11-01');
insert into public.progress_logs (id, user_id, goal_id, amount, occurred_at, local_date, source, source_ref, updated_at)
values ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', 5000, now(), '2026-11-08', 'timer', 'focus:s1', '2026-11-08T10:00:00Z');

-- server_updated_at is assigned by the server
do $$ begin
  if (select server_updated_at from public.goals where id = '20000000-0000-0000-0000-000000000001') is null then
    raise exception 'server_updated_at not set';
  end if;
end $$;

-- Duplicate source_ref for the same goal is rejected (no double counting)
do $$ begin
  begin
    insert into public.progress_logs (id, user_id, goal_id, amount, occurred_at, local_date, source, source_ref)
    values ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', 5000, now(), '2026-11-08', 'timer', 'focus:s1');
    raise exception 'duplicate source_ref was accepted';
  exception when unique_violation then null;
  end;
end $$;

-- Stale write is ignored (last-writer-wins guard)
update public.progress_logs set amount = 1, updated_at = '2026-11-01T00:00:00Z' where id = '30000000-0000-0000-0000-000000000001';
do $$ begin
  if (select amount from public.progress_logs where id = '30000000-0000-0000-0000-000000000001') <> 5000 then
    raise exception 'stale write overwrote newer data';
  end if;
end $$;
-- Newer write applies
update public.progress_logs set amount = 6000, updated_at = '2026-11-09T00:00:00Z' where id = '30000000-0000-0000-0000-000000000001';
do $$ begin
  if (select amount from public.progress_logs where id = '30000000-0000-0000-0000-000000000001') <> 6000 then
    raise exception 'newer write was not applied';
  end if;
end $$;

-- Upsert path used by the app (ON CONFLICT DO UPDATE) with a stale row returns no row
do $$
declare n int;
begin
  with up as (
    insert into public.progress_logs (id, user_id, goal_id, amount, occurred_at, local_date, source, updated_at)
    values ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', 2, now(), '2026-11-08', 'manual', '2026-01-01T00:00:00Z')
    on conflict (id) do update set amount = excluded.amount, updated_at = excluded.updated_at
    returning id
  ) select count(*) into n from up;
  if n <> 0 then raise exception 'stale upsert was applied'; end if;
end $$;

-- Act as user B: cannot see or touch A's data
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if (select count(*) from public.goals) <> 0 then raise exception 'RLS leak: B can read A goals'; end if;
  if (select count(*) from public.progress_logs) <> 0 then raise exception 'RLS leak: B can read A logs'; end if;
end $$;
update public.goals set title = 'hacked' where id = '20000000-0000-0000-0000-000000000001';
-- B cannot insert rows owned by A
do $$ begin
  begin
    insert into public.tags (id, user_id, name) values ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'x');
    raise exception 'B inserted a row for A';
  exception when insufficient_privilege then null;
  end;
end $$;
-- B cannot attach their row to A's goal (composite foreign key)
do $$ begin
  begin
    insert into public.progress_logs (id, user_id, goal_id, amount, occurred_at, local_date)
    values ('30000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-000000000001', 1, now(), '2026-11-08');
    raise exception 'B referenced A goal';
  exception when foreign_key_violation then null;
  end;
end $$;
-- Anonymous users see nothing
reset role;
set role anon;
do $$ begin
  begin
    perform count(*) from public.goals;
    raise exception 'anon can read goals';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
do $$ begin
  if (select title from public.goals where id = '20000000-0000-0000-0000-000000000001') <> 'Walk' then
    raise exception 'B modified A goal';
  end if;
end $$;

-- Account deletion removes only the caller's data
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select public.delete_my_account();
reset role;
do $$ begin
  if exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a') then raise exception 'user not deleted'; end if;
  if exists (select 1 from public.goals) then raise exception 'goals not cascaded'; end if;
  if not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000b') then raise exception 'wrong user deleted'; end if;
end $$;
select 'ALL DATABASE TESTS PASSED' as result;
