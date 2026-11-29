-- =====================================================================
-- 3일차 마이그레이션 — 2일차 스키마가 이미 실행된 Supabase 프로젝트용
-- (새 프로젝트라면 schema.sql 전체를 실행하면 되고, 이 파일은 필요 없습니다.)
-- SQL Editor에서 한 번 실행하세요. 여러 번 실행해도 안전하도록 작성했습니다.
-- =====================================================================

begin;

-- 1) profiles: Discord 신원 컬럼 + 이름 길이 제약 ------------------------
alter table public.profiles add column if not exists discord_id text;
alter table public.profiles add column if not exists discord_username text;

-- 빈 이름·너무 긴 이름을 먼저 정리한 뒤 제약을 추가
update public.profiles set display_name = '이름 미설정' where btrim(display_name) = '';
update public.profiles set display_name = left(btrim(display_name), 30) where char_length(btrim(display_name)) > 30;
alter table public.profiles alter column display_name set default '이름 미설정';
alter table public.profiles drop constraint if exists display_name_len;
alter table public.profiles add constraint display_name_len
  check (char_length(btrim(display_name)) between 1 and 30);

-- 이미 가입한 회원의 Discord 신원을 auth.users 메타데이터에서 채움
update public.profiles p
   set discord_id = coalesce(nullif(u.raw_user_meta_data ->> 'provider_id', ''), nullif(u.raw_user_meta_data ->> 'sub', '')),
       discord_username = coalesce(nullif(btrim(u.raw_user_meta_data ->> 'user_name'), ''), nullif(btrim(u.raw_user_meta_data ->> 'preferred_username'), ''))
  from auth.users u
 where u.id = p.id
   and (p.discord_id is null or p.discord_username is null);

-- 회원가입 트리거: Discord 신원 저장 + 안전한 기본 이름
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta               jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_discord_id       text;
  v_discord_username text;
  v_name             text;
begin
  v_discord_id := coalesce(nullif(meta ->> 'provider_id', ''), nullif(meta ->> 'sub', ''));
  v_discord_username := coalesce(
    nullif(btrim(meta ->> 'user_name'), ''),
    nullif(btrim(meta ->> 'preferred_username'), '')
  );

  v_name := coalesce(
    nullif(btrim(coalesce(meta ->> 'full_name', meta ->> 'name', '')), ''),
    nullif(btrim(coalesce(meta ->> 'user_name', meta ->> 'preferred_username', '')), ''),
    nullif(btrim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    '이름 미설정'
  );

  insert into public.profiles (id, display_name, discord_id, discord_username)
  values (new.id, left(v_name, 30), left(v_discord_id, 100), left(v_discord_username, 100));
  return new;
end; $$;

-- 2) profiles RLS: 승인 후 이름 변경 차단, 운영진 이름 보정 --------------
drop policy if exists "profiles: 본인 수정" on public.profiles;
drop policy if exists "profiles: 본인 이름 수정 (승인 전만)" on public.profiles;
drop policy if exists "profiles: 운영진 이름 보정" on public.profiles;

create policy "profiles: 본인 이름 수정 (승인 전만)"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and role = 'pending')
  with check (id = (select auth.uid()) and role = 'pending');

create policy "profiles: 운영진 이름 보정"
  on public.profiles for update to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

revoke insert, update, delete on public.profiles from authenticated, anon;
grant  update (display_name) on public.profiles to authenticated;

-- 3) 댓글 정합성: 빈 본문 금지 + 부모 댓글 검증 + 레이트 리밋 -----------
alter table public.notice_comments drop constraint if exists comment_body_not_blank;
alter table public.notice_comments add constraint comment_body_not_blank
  check (btrim(body) <> '') not valid;   -- 기존 데이터는 건드리지 않고, 앞으로 들어오는 행만 검사

create or replace function public.check_comment_parent()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  parent_notice_id bigint;
  parent_parent_id bigint;
begin
  if new.parent_id is null then
    return new;
  end if;

  select c.notice_id, c.parent_id
    into parent_notice_id, parent_parent_id
    from public.notice_comments c
   where c.id = new.parent_id;

  if parent_notice_id is null
     or parent_notice_id <> new.notice_id
     or parent_parent_id is not null then
    raise exception 'invalid_parent_comment' using errcode = 'P0001';
  end if;

  return new;
end; $$;

drop trigger if exists notice_comments_parent_check on public.notice_comments;
drop trigger if exists notice_comments_2_parent_check on public.notice_comments;
create trigger notice_comments_2_parent_check
  before insert or update on public.notice_comments
  for each row execute function public.check_comment_parent();

create or replace function public.rate_limit_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  recent int;
begin
  select count(*) into recent
    from public.notice_comments
   where author_id = new.author_id
     and created_at > now() - interval '1 minute';

  if recent >= 6 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  return new;
end; $$;

drop trigger if exists notice_comments_rate_limit on public.notice_comments;
drop trigger if exists notice_comments_1_rate_limit on public.notice_comments;
create trigger notice_comments_1_rate_limit
  before insert on public.notice_comments
  for each row execute function public.rate_limit_comment();

-- 댓글 조회·작성 정책에 is_member() 명시
drop policy if exists "comments: 볼 수 있는 공지의 댓글 조회" on public.notice_comments;
create policy "comments: 볼 수 있는 공지의 댓글 조회"
  on public.notice_comments for select to authenticated
  using (
    (select public.is_member())
    and exists (select 1 from public.notices n where n.id = notice_id)
  );

drop policy if exists "comments: 볼 수 있는 공지에 본인 이름으로 작성" on public.notice_comments;
create policy "comments: 볼 수 있는 공지에 본인 이름으로 작성"
  on public.notice_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_member())
    and exists (select 1 from public.notices n where n.id = notice_id)
  );

-- 4) 확인 이력(append-only) + 확인 기록 위조 방지 + 레이트 리밋 ----------
create table if not exists public.notice_ack_events (
  id         uuid primary key default gen_random_uuid(),
  notice_id  bigint not null references public.notices(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  action     text not null check (action in ('ack', 'unack')),
  created_at timestamptz not null default now()
);

create index if not exists notice_ack_events_notice_idx on public.notice_ack_events (notice_id, created_at desc);
create index if not exists notice_ack_events_user_idx   on public.notice_ack_events (user_id, created_at desc);

-- 지금 확인 상태를 이력의 시작점으로 남김 (이미 있는 기록은 건너뜀)
insert into public.notice_ack_events (notice_id, user_id, action, created_at)
select r.notice_id, r.user_id, 'ack', r.read_at
  from public.notice_reads r
 where not exists (
   select 1 from public.notice_ack_events e
    where e.notice_id = r.notice_id and e.user_id = r.user_id
 );

create or replace function public.log_notice_ack()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notice_ack_events (notice_id, user_id, action)
    values (new.notice_id, new.user_id, 'ack');
    return new;
  else
    insert into public.notice_ack_events (notice_id, user_id, action)
    values (old.notice_id, old.user_id, 'unack');
    return old;
  end if;
end; $$;

drop trigger if exists notice_reads_log_ack on public.notice_reads;
create trigger notice_reads_log_ack
  after insert or delete on public.notice_reads
  for each row execute function public.log_notice_ack();

create or replace function public.rate_limit_ack()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.notice_reads r
     where r.notice_id = new.notice_id and r.user_id = new.user_id
  ) then
    return null;
  end if;

  if exists (
    select 1 from public.notice_ack_events e
     where e.user_id = new.user_id
       and e.created_at > now() - interval '10 seconds'
  ) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  return new;
end; $$;

drop trigger if exists notice_reads_1_rate_limit on public.notice_reads;
create trigger notice_reads_1_rate_limit
  before insert on public.notice_reads
  for each row execute function public.rate_limit_ack();

alter table public.notice_ack_events enable row level security;
revoke insert, update, delete on public.notice_ack_events from authenticated, anon;
drop policy if exists "ack events: 운영진 기록 조회" on public.notice_ack_events;
create policy "ack events: 운영진 기록 조회"
  on public.notice_ack_events for select to authenticated
  using ((select public.is_staff()));

-- 확인 기록 INSERT는 notice_id만 허용 (user_id·read_at 위조 차단) + 확인 요청 공지만
drop policy if exists "reads: 볼 수 있는 공지에 본인 확인 기록" on public.notice_reads;
drop policy if exists "reads: 확인 요청한 공지에 본인 확인 기록" on public.notice_reads;
create policy "reads: 확인 요청한 공지에 본인 확인 기록"
  on public.notice_reads for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.notices n
       where n.id = notice_id and n.requires_ack
    )
  );

revoke insert, update on public.notice_reads from authenticated, anon;
grant  insert (notice_id) on public.notice_reads to authenticated;

-- 5) RPC 교체·추가 -------------------------------------------------------
drop function if exists public.notice_read_status(bigint);
create or replace function public.notice_read_status(p_notice_id bigint)
returns table (user_id uuid, display_name text, discord_username text, read_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.display_name, p.discord_username, r.read_at
  from public.profiles p
  left join public.notice_reads r
    on r.user_id = p.id and r.notice_id = p_notice_id
  where p.role = 'student'
    and public.is_staff()
  order by r.read_at nulls first, p.display_name;
$$;

create or replace function public.set_user_role(
  p_user       uuid,
  p_role       public.user_role,
  p_staff_type public.staff_type default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'user_not_found' using errcode = 'P0001';
  end if;

  if p_user = auth.uid() and p_role <> 'staff' then
    raise exception 'cannot_change_own_role' using errcode = 'P0001';
  end if;

  if p_role = 'staff' then
    if p_staff_type is null then
      raise exception 'staff_type_required' using errcode = 'P0001';
    end if;
    update public.profiles set role = 'staff', staff_type = p_staff_type where id = p_user;
  else
    update public.profiles set role = p_role, staff_type = null where id = p_user;
  end if;
end; $$;

revoke execute on function public.set_user_role(uuid, public.user_role, public.staff_type) from public, anon;
grant  execute on function public.set_user_role(uuid, public.user_role, public.staff_type) to authenticated;

create or replace function public.list_users_for_staff()
returns table (
  id               uuid,
  display_name     text,
  role             public.user_role,
  staff_type       public.staff_type,
  discord_id       text,
  discord_username text,
  created_at       timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.role, p.staff_type, p.discord_id, p.discord_username, p.created_at
  from public.profiles p
  where public.is_staff()
  order by p.created_at desc;
$$;

revoke execute on function public.list_users_for_staff() from public, anon;
grant  execute on function public.list_users_for_staff() to authenticated;

commit;
