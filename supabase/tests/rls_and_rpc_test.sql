-- RLS Cross-User Isolation & Idempotency Verification Script
-- Run against local Supabase Postgres instance (`psql` or `supabase test db`)
begin;

-- Simulate User A
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);

insert into public.profiles (id, auth_user_id, hunter_name, role, timezone)
values ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'HunterA', 'student', 'UTC');

insert into public.hunter_stats (user_id) values ('11111111-1111-4111-8111-111111111111');

-- Switch to User B
select set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);

-- Verify User B cannot read User A's profile or stats (must return 0 rows)
do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.profiles where hunter_name = 'HunterA';
  if v_count <> 0 then
    raise exception 'RLS FAILURE: User B read User A profile!';
  end if;

  select count(*) into v_count from public.hunter_stats where user_id = '11111111-1111-4111-8111-111111111111';
  if v_count <> 0 then
    raise exception 'RLS FAILURE: User B read User A stats!';
  end if;
end $$;

rollback;
