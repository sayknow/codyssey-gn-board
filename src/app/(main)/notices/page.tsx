import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { CATEGORY_META, isCategory } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { NoticeCard } from "@/components/notices/NoticeCard";
import { NoticeFilters } from "@/components/notices/NoticeFilters";
import { NoticePagination } from "@/components/notices/NoticePagination";
import { PinIcon } from "@/components/notices/PinIcon";
import type { AckSummary, NoticeWithStats } from "@/types/app";

const PAGE_SIZE = 20;

// PostgREST or() 필터 문법을 깨뜨리는 문자와 와일드카드 제거
function sanitizeKeyword(q?: string) {
  return (q ?? "").replace(/[,()"'\\%_*]/g, " ").trim().slice(0, 50);
}

function parsePage(value?: string) {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, 10_000); // 비정상적으로 큰 값 방지
}

export default async function NoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const category = isCategory(params.category) ? params.category : undefined;
  const keyword = sanitizeKeyword(params.q);
  const page = parsePage(params.page);

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();
  let query = supabase
    .from("notices")
    .select(
      "id, title, body, category, visibility, is_pinned, requires_ack, created_at, updated_at, author:profiles(display_name), comments:notice_comments(count), reads:notice_reads(user_id)",
      { count: "exact" },
    )
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (category) query = query.eq("category", category);
  if (keyword) query = query.or(`title.ilike.%${keyword}%,body.ilike.%${keyword}%`);

  // 프로필 조회와 공지 목록 조회를 동시에 출발시킨다(프로필 왕복이 목록 조회 뒤에 줄 서지 않게).
  // 목록 쿼리는 프로필 값에 의존하지 않는다.
  const [profile, noticeRes] = await Promise.all([requireMember(), query]);
  const isStaff = profile.role === "staff";
  const { data, error, count } = noticeRes;
  const notices = (data ?? []) as unknown as NoticeWithStats[];
  const total = count ?? 0;

  // 운영진의 '확인 n/전체' 표시에는 승인된 교육생 수가 필요한데,
  // 확인이 필요한 공개 공지가 있을 때만 조회한다.
  let studentCount = 0;
  if (isStaff && notices.some((n) => n.requires_ack && n.visibility === "public")) {
    const { count: studentTotal } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student");
    studentCount = studentTotal ?? 0;
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const ackOf = (n: NoticeWithStats): AckSummary | null => {
    if (!n.requires_ack) return null;
    if (isStaff) {
      return n.visibility === "public" ? { kind: "staff", count: n.reads.length, total: studentCount } : null;
    }
    return { kind: "student", done: n.reads.length > 0 };
  };
  const card = (n: NoticeWithStats) => (
    <NoticeCard key={n.id} notice={n} isStaff={isStaff} commentCount={n.comments[0]?.count ?? 0} ack={ackOf(n)} />
  );
  const pinned = notices.filter((n) => n.is_pinned);
  const rest = notices.filter((n) => !n.is_pinned);
  const filtering = Boolean(category || keyword);
  // 페이지 번호가 범위를 넘으면(예: 삭제로 건수가 줄어듦) 안내
  const outOfRange = !error && notices.length === 0 && total > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">공지</h1>
        {isStaff && (
          <Link href="/notices/new" className="rounded-md bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-strong">
            공지 작성
          </Link>
        )}
      </div>

      <NoticeFilters category={category} q={keyword || undefined} isStaff={isStaff} />

      {error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          공지를 불러오지 못했어요. 새로고침해 주세요.
        </p>
      )}

      {keyword && !error && (
        <p className="text-sm text-muted">
          ‘{keyword}’ 검색 결과 {total}건{" "}
          <Link href={category ? `/notices?category=${category}` : "/notices"} className="ml-1 text-primary underline-offset-4 hover:underline">
            검색 지우기
          </Link>
        </p>
      )}

      {pinned.length > 0 && (
        <section aria-labelledby="pinned-heading">
          <h2 id="pinned-heading" className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-pin">
            <PinIcon className="size-4" />
            고정된 공지
          </h2>
          <ul className="space-y-2">
            {pinned.map(card)}
          </ul>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-label="공지 목록">
          <ul className="space-y-2">
            {rest.map(card)}
          </ul>
        </section>
      )}

      {outOfRange && (
        <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
          <p className="text-muted">{page}페이지에 보여 줄 공지가 없어요. 공지가 삭제되어 쪽수가 줄었을 수 있어요.</p>
          <Link
            href={page > 1 ? "?page=1" : "/notices"}
            className="mt-4 inline-block rounded-md border border-line bg-surface px-4 py-2 font-medium hover:bg-canvas"
          >
            첫 페이지로
          </Link>
        </div>
      )}

      {!error && notices.length === 0 && total === 0 && (
        <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
          {filtering ? (
            <p className="text-muted">
              {keyword ? `‘${keyword}’에 맞는 공지가 없어요. ` : `${CATEGORY_META[category!].label} 공지가 아직 없어요. `}
              다른 단어로 검색하거나 전체 카테고리를 확인해 보세요.
            </p>
          ) : isStaff ? (
            <>
              <p className="text-muted">아직 올라온 공지가 없어요. 첫 공지를 올려 보세요.</p>
              <Link href="/notices/new" className="mt-4 inline-block rounded-md bg-primary px-4 py-2 font-semibold text-white">
                공지 작성
              </Link>
            </>
          ) : (
            <p className="text-muted">아직 올라온 공지가 없어요.</p>
          )}
        </div>
      )}

      {!error && total > 0 && (
        <NoticePagination page={page} totalPages={totalPages} total={total} category={category} q={keyword || undefined} />
      )}
    </div>
  );
}
