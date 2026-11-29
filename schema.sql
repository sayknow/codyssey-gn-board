-- =====================================================================
-- 코디세이 경남캠퍼스 공지·일정 통합 웹앱 — Supabase 스키마 초안 (MVP)
-- Supabase SQL Editor에서 위에서부터 순서대로 실행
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
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role         public.user_role not null default 'pending',
  staff_type   public.staff_type,
  created_at   timestamptz not null default now(),
  constraint staff_type_only_for_staff check (staff_type is null or role = 'staff')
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
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1),
      ''
    )
  );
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
  updated_at timestamptz not null default now()
);

create index notice_comments_notice_idx on public.notice_comments (notice_id, created_at);

create trigger notice_comments_updated_at before update on public.notice_comments
  for each row execute function public.set_updated_at();

-- 6. notice_reads (확인 체크) -------------------------------------------
create table public.notice_reads (
  notice_id bigint not null references public.notices(id) on delete cascade,
  user_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  read_at   timestamptz not null default now(),
  primary key (notice_id, user_id)
);

create index notice_reads_user_idx on public.notice_reads (user_id);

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
alter table public.profiles        enable row level security;
alter table public.notices         enable row level security;
alter table public.notice_comments enable row level security;
alter table public.notice_reads    enable row level security;
alter table public.events          enable row level security;

-- profiles --------------------------------------------------------------
create policy "profiles: 회원은 전체 조회, 본인은 항상 조회"
  on public.profiles for select to authenticated
  using ((select public.is_member()) or id = (select auth.uid()));

create policy "profiles: 본인 수정"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- role 자가 승격 방지: 본인은 display_name만 수정 가능
revoke update on public.profiles from authenticated, anon;
grant  update (display_name) on public.profiles to authenticated;
-- ※ MVP에서는 역할 변경(승인/운영진 지정)을 Supabase 대시보드 Table Editor에서 처리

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
-- 하위 쿼리의 notices에도 RLS가 적용되므로 "볼 수 있는 공지"의 댓글만 보임
create policy "comments: 볼 수 있는 공지의 댓글 조회"
  on public.notice_comments for select to authenticated
  using (exists (select 1 from public.notices n where n.id = notice_id));

create policy "comments: 볼 수 있는 공지에 본인 이름으로 작성"
  on public.notice_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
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

create policy "reads: 볼 수 있는 공지에 본인 확인 기록"
  on public.notice_reads for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.notices n where n.id = notice_id)
  );

create policy "reads: 본인 확인 취소"
  on public.notice_reads for delete to authenticated
  using (user_id = (select auth.uid()));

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
create or replace function public.notice_read_status(p_notice_id bigint)
returns table (user_id uuid, display_name text, read_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.display_name, r.read_at
  from public.profiles p
  left join public.notice_reads r
    on r.user_id = p.id and r.notice_id = p_notice_id
  where p.role = 'student'
    and public.is_staff()
  order by r.read_at nulls first, p.display_name;
$$;
