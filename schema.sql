-- =====================================================================
-- 코디세이 경남캠퍼스 공지·일정 통합 웹앱 — Supabase 스키마 (3일차)
-- Supabase SQL Editor에서 위에서부터 순서대로 실행
-- ※ 2일차 스키마를 이미 실행한 프로젝트를 업데이트할 때는 migrations/day3.sql을 실행
-- =====================================================================

-- 0. 확장 -------------------------------------------------------------
create extension if not exists pg_trgm with schema extensions;  -- 한글 부분검색(ILIKE)용

-- 1. ENUM 타입 ---------------------------------------------------------
create type public.user_role       as enum ('pending', 'student', 'staff');      -- pending = 가입 후 승인 대기
create type public.staff_type      as enum ('TP', 'PM', 'FT');                   -- 운영진 세부 소속(표시용)
create type public.notice_category as enum ('schedule', 'assignment', 'admin', 'staff_internal');
                                         -- 일정 / 과제·동료평가 / 장학금·행정 / 운영진 내부
create type public.visibility      as enum ('public', 'staff');
create type public.event_kind      as enum ('event', 'deadline');                -- 일반 일정 / 마감

-- 2. 공통 트리거 함수 ---------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end; $$;

-- 3. profiles ----------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  display_name     text not null default '이름 미설정',
  role             public.user_role not null default 'pending',
  staff_type       public.staff_type,
  discord_id       text,                      -- Discord 계정 고유 ID (불변, 신원 확인용)
  discord_username text,                      -- Discord 핸들 (@표시용, 바뀔 수 있음)
  created_at       timestamptz not null default now(),
  constraint staff_type_only_for_staff check (staff_type is null or role = 'staff'),
  -- 빈 이름·거대 이름을 API로도 넣지 못하게 (앱의 1~30자 검증과 동일)
  constraint display_name_len check (char_length(btrim(display_name)) between 1 and 30)
);

-- 권한 헬퍼 (security definer → profiles RLS 재귀 방지)
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'staff');
$$;

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('student', 'staff'));
$$;

-- 회원가입 시 profiles 자동 생성 (기본값 pending)
-- Discord OAuth 메타데이터에서 신원 정보를 함께 저장해, 운영진이 명단과 대조할 수 있게 함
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

  -- 표시 이름: 실명(full_name/name) → 디스코드 핸들 → 이메일 앞부분 → '이름 미설정'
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. notices -----------------------------------------------------------
create table public.notices (
  id           bigint generated always as identity primary key,
  title        text not null check (char_length(title) between 1 and 200),
  body         text not null default '',
  category     public.notice_category not null,
  visibility   public.visibility not null default 'public',
  is_pinned    boolean not null default false,
  requires_ack boolean not null default false,   -- '확인했어요' 버튼 노출 여부
  author_id    uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- '운영진 내부' 카테고리는 반드시 운영진 전용
  constraint staff_internal_is_staff_only check (category <> 'staff_internal' or visibility = 'staff')
);

create index notices_list_idx     on public.notices (is_pinned desc, created_at desc);
create index notices_category_idx on public.notices (category, created_at desc);
create index notices_title_trgm   on public.notices using gin (title extensions.gin_trgm_ops);
create index notices_body_trgm    on public.notices using gin (body  extensions.gin_trgm_ops);

create trigger notices_updated_at before update on public.notices
  for each row execute function public.set_updated_at();

-- 5. notice_comments ---------------------------------------------------
create table public.notice_comments (
  id         bigint generated always as identity primary key,
  notice_id  bigint not null references public.notices(id) on delete cascade,
  parent_id  bigint references public.notice_comments(id) on delete cascade,  -- 답글(1단계만 UI 지원)
  author_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comment_body_not_blank check (btrim(body) <> '')
);

create index notice_comments_notice_idx on public.notice_comments (notice_id, created_at);

create trigger notice_comments_updated_at before update on public.notice_comments
  for each row execute function public.set_updated_at();

-- 답글은 '같은 공지의 최상위 댓글'에만 달 수 있음 (API 직접 호출 시 고아 댓글 방지)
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

create trigger notice_comments_2_parent_check
  before insert or update on public.notice_comments
  for each row execute function public.check_comment_parent();

-- 가벼운 레이트 리밋: 한 사람이 1분에 6건까지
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

create trigger notice_comments_1_rate_limit
  before insert on public.notice_comments
  for each row execute function public.rate_limit_comment();

-- 6. notice_reads (확인 체크) + notice_ack_events (확인 이력) ------------
create table public.notice_reads (
  notice_id bigint not null references public.notices(id) on delete cascade,
  user_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  read_at   timestamptz not null default now(),
  primary key (notice_id, user_id)
);

create index notice_reads_user_idx on public.notice_reads (user_id);

-- 확인/취소 이력은 지우지 않고 append-only로 남김 (확인율 보고의 근거)
create table public.notice_ack_events (
  id         uuid primary key default gen_random_uuid(),
  notice_id  bigint not null references public.notices(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  action     text not null check (action in ('ack', 'unack')),
  created_at timestamptz not null default now()
);

create index notice_ack_events_notice_idx on public.notice_ack_events (notice_id, created_at desc);
create index notice_ack_events_user_idx   on public.notice_ack_events (user_id, created_at desc);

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

create trigger notice_reads_log_ack
  after insert or delete on public.notice_reads
  for each row execute function public.log_notice_ack();

-- 확인 토글 도배 방지: 10초에 1건 (이미 확인한 상태의 중복 클릭은 조용히 무시)
create or replace function public.rate_limit_ack()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.notice_reads r
     where r.notice_id = new.notice_id and r.user_id = new.user_id
  ) then
    return null;  -- 이미 확인함 → INSERT를 건너뜀 (unique violation 대신 무해하게 처리)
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

create trigger notice_reads_1_rate_limit
  before insert on public.notice_reads
  for each row execute function public.rate_limit_ack();

-- 7. events (일정·마감) --------------------------------------------------
create table public.events (
  id          bigint generated always as identity primary key,
  title       text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  kind        public.event_kind not null default 'event',
  location    text,
  audience    text,                       -- 대상 (예: 전체, 1기, 운영진)
  starts_at   timestamptz not null,       -- 마감(deadline)이면 마감 시각
  ends_at     timestamptz,
  all_day     boolean not null default false,
  visibility  public.visibility not null default 'public',
  notice_id   bigint references public.notices(id) on delete set null,  -- 관련 공지 링크
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint ends_after_starts check (ends_at is null or ends_at >= starts_at)
);

create index events_starts_idx on public.events (starts_at);

create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- =====================================================================
-- RLS
-- (select fn()) 형태는 행마다 함수가 재실행되지 않도록 하는 성능 패턴
-- =====================================================================
alter table public.profiles          enable row level security;
alter table public.notices           enable row level security;
alter table public.notice_comments   enable row level security;
alter table public.notice_reads      enable row level security;
alter table public.notice_ack_events enable row level security;
alter table public.events            enable row level security;

-- profiles --------------------------------------------------------------
create policy "profiles: 회원은 전체 조회, 본인은 항상 조회"
  on public.profiles for select to authenticated
  using ((select public.is_member()) or id = (select auth.uid()));

-- 승인 전(pending)에만 본인이 이름을 바꿀 수 있음 → 승인 후 실명 위장 차단
create policy "profiles: 본인 이름 수정 (승인 전만)"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and role = 'pending')
  with check (id = (select auth.uid()) and role = 'pending');

-- 승인 후 이름 보정은 운영진만 (오타·동명이인 정리용)
create policy "profiles: 운영진 이름 보정"
  on public.profiles for update to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));

-- role·staff_type 자가 승격 방지: 본인/운영진 모두 display_name 컬럼만 수정 가능
-- (역할 변경은 아래 set_user_role RPC로만)
revoke insert, update, delete on public.profiles from authenticated, anon;
grant  update (display_name) on public.profiles to authenticated;

-- notices ---------------------------------------------------------------
create policy "notices: 회원 조회 (운영진 전용은 운영진만)"
  on public.notices for select to authenticated
  using ((select public.is_member()) and (visibility = 'public' or (select public.is_staff())));

create policy "notices: 운영진 작성"
  on public.notices for insert to authenticated
  with check ((select public.is_staff()) and author_id = (select auth.uid()));

create policy "notices: 운영진 수정"
  on public.notices for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy "notices: 운영진 삭제"
  on public.notices for delete to authenticated
  using ((select public.is_staff()));

-- notice_comments -------------------------------------------------------
-- 하위 쿼리의 notices에도 RLS가 적용되지만, notices 공개 범위를 넓혀도 댓글이 따라 열리지 않도록
-- is_member()를 명시 (2겹 방어)
create policy "comments: 볼 수 있는 공지의 댓글 조회"
  on public.notice_comments for select to authenticated
  using (
    (select public.is_member())
    and exists (select 1 from public.notices n where n.id = notice_id)
  );

create policy "comments: 볼 수 있는 공지에 본인 이름으로 작성"
  on public.notice_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_member())
    and exists (select 1 from public.notices n where n.id = notice_id)
  );

create policy "comments: 본인 수정"
  on public.notice_comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));

create policy "comments: 본인 또는 운영진 삭제"
  on public.notice_comments for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_staff()));

-- 댓글은 본문만 수정 가능 (notice_id 이동 방지)
revoke update on public.notice_comments from authenticated, anon;
grant  update (body) on public.notice_comments to authenticated;

-- notice_reads ----------------------------------------------------------
create policy "reads: 본인 기록 또는 운영진 전체 조회"
  on public.notice_reads for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));

-- '확인 요청'이 켜진, 볼 수 있는 공지에만 본인 확인 기록
create policy "reads: 확인 요청한 공지에 본인 확인 기록"
  on public.notice_reads for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.notices n
       where n.id = notice_id and n.requires_ack
    )
  );

create policy "reads: 본인 확인 취소"
  on public.notice_reads for delete to authenticated
  using (user_id = (select auth.uid()));

-- user_id·read_at 클라이언트 위조 방지: notice_id만 INSERT 허용 (나머지는 기본값 강제)
revoke insert, update on public.notice_reads from authenticated, anon;
grant  insert (notice_id) on public.notice_reads to authenticated;

-- notice_ack_events -----------------------------------------------------
-- 이력은 트리거(security definer)만 기록. 사용자는 조회만, 그것도 운영진만.
revoke insert, update, delete on public.notice_ack_events from authenticated, anon;

create policy "ack events: 운영진 기록 조회"
  on public.notice_ack_events for select to authenticated
  using ((select public.is_staff()));

-- events ----------------------------------------------------------------
create policy "events: 회원 조회 (운영진 전용은 운영진만)"
  on public.events for select to authenticated
  using ((select public.is_member()) and (visibility = 'public' or (select public.is_staff())));

create policy "events: 운영진 작성"
  on public.events for insert to authenticated
  with check ((select public.is_staff()));

create policy "events: 운영진 수정"
  on public.events for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy "events: 운영진 삭제"
  on public.events for delete to authenticated
  using ((select public.is_staff()));

-- =====================================================================
-- RPC: 공지별 확인 현황 (확인자 + 미확인자, 운영진만 결과 반환)
-- =====================================================================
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

-- =====================================================================
-- RPC: 회원 역할 변경 (운영진 화면 /admin/users 전용)
-- =====================================================================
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

  -- 마지막 운영진이 실수로 본인 권한을 내려 관리자가 사라지는 일 방지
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

-- =====================================================================
-- RPC: 운영진용 회원 목록 (Discord ID·가입일 포함)
-- profiles의 모든 컬럼을 일반 회원 API에 열지 않으려고 definer RPC로 감쌈
-- =====================================================================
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
