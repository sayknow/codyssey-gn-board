import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserId, requireMember } from "@/lib/auth";
import { daysUntil, ddayLabel, formatDateTime, formatShortDate } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import { AckSection } from "@/components/notices/AckSection";
import { CategoryChip } from "@/components/notices/CategoryChip";
import { CommentThread } from "@/components/notices/CommentThread";
import { PinIcon } from "@/components/notices/PinIcon";
import { ReadStatusPanel } from "@/components/notices/ReadStatusPanel";
import type { Comment, Notice, ReadStatusRow } from "@/types/app";

export default async function NoticeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  // 남은 왕복을 줄이려고, 공지 상세에 필요한 조회를 모두 한 번에 출발시킨다.
  // (예전에는 notice 조회가 끝나야 requires_ack을 알 수 있어 댓글·일정이 줄을 섰다)
  // getUserId는 JWT를 로컬에서 검증하므로 네트워크 왕복이 없고, 내 확인 기록 조회의
  // 조건으로만 쓴다. 프로필·공지·댓글·일정 조회는 서로를 기다리지 않는다.
  const userId = await getUserId();
  const supabase = await createClient();

  const [profile, noticeRes, commentsRes, eventsRes, myReadRes] = await Promise.all([
    requireMember(),
    supabase
      .from("notices")
      .select(
        "id, title, body, category, visibility, is_pinned, requires_ack, created_at, updated_at, author:profiles(display_name)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("notice_comments")
      .select("id, notice_id, parent_id, author_id, body, created_at, author:profiles(display_name, role, discord_username)")
      .eq("notice_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("events")
      .select("id, title, kind, starts_at")
      .eq("notice_id", id)
      .order("starts_at", { ascending: true }),
    userId
      ? supabase.from("notice_reads").select("read_at").eq("notice_id", id).eq("user_id", userId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const isStaff = profile.role === "staff";

  // RLS로 볼 수 없는 공지도 null → 404
  if (!noticeRes.data) notFound();
  const notice = noticeRes.data as unknown as Notice;

  // 운영진의 확인 현황 패널은 확인이 필요한 공개 공지에서만 쓴다 → 그때만 조회
  let statusRows: ReadStatusRow[] = [];
  if (notice.requires_ack && isStaff && notice.visibility === "public") {
    const { data } = await supabase.rpc("notice_read_status", { p_notice_id: id });
    statusRows = (data ?? []) as ReadStatusRow[];
  }

  const comments = (commentsRes.data ?? []) as unknown as Comment[];
  const myReadAt = (myReadRes.data as { read_at: string } | null)?.read_at ?? null;
  const relatedEvents = (eventsRes.data ?? []) as { id: number; title: string; kind: string; starts_at: string }[];

  return (
    <div className="space-y-4">
      <Link href="/notices" className="text-sm text-muted hover:text-ink">
        공지 목록으로
      </Link>

      <article className="rounded-xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-1.5">
          {notice.is_pinned && <PinIcon className="size-4 text-pin" />}
          <CategoryChip category={notice.category} />
          {notice.visibility === "staff" && (
            <span className="rounded bg-cat-staff/10 px-1.5 py-0.5 text-xs font-medium text-cat-staff">운영진만</span>
          )}
        </div>
        <h1 className="mt-2 text-2xl leading-snug font-bold tracking-tight">{notice.title}</h1>
        <p className="mt-2 flex flex-wrap gap-2 text-sm text-muted">
          <span>{notice.author?.display_name ?? "운영진"}</span>
          <time dateTime={notice.created_at}>{formatDateTime(notice.created_at)}</time>
        </p>
        <div className="mt-6 max-w-prose border-t border-line pt-6 leading-[1.8] whitespace-pre-wrap">
          {notice.body || <span className="text-muted">내용 없음</span>}
        </div>

        {relatedEvents.length > 0 && (
          <div className="mt-6 rounded-lg bg-canvas px-4 py-3">
            <h2 className="text-sm font-semibold">관련 일정</h2>
            <ul className="mt-1.5 space-y-1 text-sm">
              {relatedEvents.map((e) => {
                const days = daysUntil(e.starts_at);
                return (
                  <li key={e.id} className="flex items-center gap-2">
                    <span className="text-muted tabular-nums">{formatShortDate(e.starts_at)}</span>
                    <Link href="/schedule" className="hover:underline">
                      {e.title}
                    </Link>
                    {e.kind === "deadline" && days >= 0 && (
                      <span className="rounded bg-danger/10 px-1.5 text-xs font-semibold text-danger">{ddayLabel(days)}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {isStaff && (
          <div className="mt-8 flex justify-end gap-1 border-t border-line pt-4">
            <Link href={`/schedule/new?notice=${notice.id}`} className="rounded-md px-3 py-1.5 text-sm font-medium text-muted hover:bg-canvas hover:text-ink">
              관련 일정 등록
            </Link>
            <Link href={`/notices/${notice.id}/edit`} className="rounded-md px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10">
              공지 수정
            </Link>
          </div>
        )}
      </article>

      {notice.requires_ack && !isStaff && (
        <AckSection noticeId={notice.id} readAtLabel={myReadAt ? formatDateTime(myReadAt) : null} />
      )}
      {notice.requires_ack && isStaff && notice.visibility === "public" && <ReadStatusPanel rows={statusRows} />}

      <CommentThread noticeId={notice.id} comments={comments} profile={profile} />
    </div>
  );
}
