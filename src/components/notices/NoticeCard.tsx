import Link from "next/link";
import { togglePin } from "@/app/(main)/notices/actions";
import { CATEGORY_META } from "@/lib/constants";
import { formatDateTime } from "@/lib/date";
import { ActionButton } from "@/components/ui/ActionButton";
import { LinkPendingOverlay } from "@/components/ui/LinkPending";
import type { AckSummary, Notice } from "@/types/app";
import { CategoryChip } from "./CategoryChip";
import { PinIcon } from "./PinIcon";

type Props = {
  notice: Notice;
  isStaff: boolean;
  commentCount: number;
  ack: AckSummary | null; // requires_ack가 아닌 공지는 null
};

function AckBadge({ ack }: { ack: AckSummary }) {
  if (ack.kind === "staff") {
    const complete = ack.total > 0 && ack.count >= ack.total;
    return (
      <span
        className={`rounded px-1.5 py-0.5 text-xs font-medium tabular-nums ${
          complete ? "bg-cat-schedule/10 text-cat-schedule" : "border border-primary/30 text-primary"
        }`}
      >
        확인 {ack.count}/{ack.total}
      </span>
    );
  }
  return ack.done ? (
    <span className="rounded bg-cat-schedule/10 px-1.5 py-0.5 text-xs font-medium text-cat-schedule">확인함</span>
  ) : (
    <span className="rounded border border-primary/30 px-1.5 py-0.5 text-xs font-medium text-primary">확인 필요</span>
  );
}

export function NoticeCard({ notice, isStaff, commentCount, ack }: Props) {
  const edge = notice.is_pinned ? "border-l-pin" : CATEGORY_META[notice.category].edge;
  const surface = notice.is_pinned ? "bg-pin-soft" : "bg-surface";
  const preview = notice.body.replace(/\s+/g, " ").slice(0, 140);

  return (
    <li className={`flex items-start rounded-lg border border-line border-l-4 ${edge} ${surface}`}>
      <Link
        href={`/notices/${notice.id}`}
        className="relative min-w-0 flex-1 rounded-lg px-4 py-3.5 transition-colors active:bg-canvas"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {notice.is_pinned && <PinIcon className="size-4 text-pin" />}
          <CategoryChip category={notice.category} />
          {notice.visibility === "staff" && notice.category !== "staff_internal" && (
            <span className="rounded bg-cat-staff/10 px-1.5 py-0.5 text-xs font-medium text-cat-staff">
              운영진만
            </span>
          )}
          {ack && <AckBadge ack={ack} />}
        </div>
        <h3 className="mt-1.5 text-[17px] leading-snug font-semibold">{notice.title}</h3>
        {preview && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{preview}</p>}
        <p className="mt-2 flex flex-wrap gap-x-2 text-xs text-muted">
          <span>{notice.author?.display_name ?? "운영진"}</span>
          <time dateTime={notice.created_at}>{formatDateTime(notice.created_at)}</time>
          {commentCount > 0 && <span className="font-medium text-ink">댓글 {commentCount}</span>}
        </p>
        <LinkPendingOverlay className="bg-ink/[0.05] ring-1 ring-inset ring-primary/15" />
      </Link>
      {isStaff && (
        <div className="p-2.5">
          <ActionButton
            action={togglePin.bind(null, notice.id, !notice.is_pinned)}
            label={notice.is_pinned ? "고정 해제" : "상단 고정"}
            pendingText="변경 중…"
            className={`rounded-md px-2 py-1 text-xs font-medium ${
              notice.is_pinned ? "text-pin hover:bg-pin/15" : "text-muted hover:bg-canvas hover:text-ink"
            }`}
            errorClassName="max-w-40"
          />
        </div>
      )}
    </li>
  );
}
