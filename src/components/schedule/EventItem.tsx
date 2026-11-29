import Link from "next/link";
import { daysUntil, formatShortDate, formatTime, kstDateKey } from "@/lib/date";
import type { CalendarEvent } from "@/types/app";
import { DdayBadge } from "./DdayBadge";

function timeLabel(e: CalendarEvent) {
  if (e.kind === "deadline") return e.all_day ? "종일 마감" : `${formatTime(e.starts_at)}까지`;
  const multiDay = e.ends_at && kstDateKey(e.ends_at) !== kstDateKey(e.starts_at);
  if (e.all_day) return multiDay ? `종일, ${formatShortDate(e.ends_at!)}까지` : "종일";
  if (!e.ends_at) return formatTime(e.starts_at);
  return multiDay
    ? `${formatTime(e.starts_at)} ~ ${formatShortDate(e.ends_at)} ${formatTime(e.ends_at)}`
    : `${formatTime(e.starts_at)} ~ ${formatTime(e.ends_at)}`;
}

export function EventItem({ event, isStaff }: { event: CalendarEvent; isStaff: boolean }) {
  const isDeadline = event.kind === "deadline";

  return (
    <li
      className={`rounded-lg border bg-surface px-4 py-3 ${
        isDeadline ? "border-danger/25 border-l-4 border-l-danger" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="font-medium tabular-nums">{timeLabel(event)}</span>
            {isDeadline && (
              <>
                <span className="text-xs font-semibold text-danger">마감</span>
                <DdayBadge days={daysUntil(event.starts_at)} />
              </>
            )}
            {event.visibility === "staff" && (
              <span className="rounded bg-cat-staff/10 px-1.5 py-0.5 text-xs font-medium text-cat-staff">운영진만</span>
            )}
          </p>
          <h3 className="mt-1 leading-snug font-semibold">{event.title}</h3>
          {(event.location || event.audience) && (
            <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted">
              {event.location && (
                <div className="flex gap-1">
                  <dt>장소</dt>
                  <dd className="text-ink">{event.location}</dd>
                </div>
              )}
              {event.audience && (
                <div className="flex gap-1">
                  <dt>대상</dt>
                  <dd className="text-ink">{event.audience}</dd>
                </div>
              )}
            </dl>
          )}
          {event.description && (
            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed whitespace-pre-wrap text-muted">
              {event.description}
            </p>
          )}
          {event.notice && (
            <Link href={`/notices/${event.notice.id}`} className="mt-1.5 inline-block text-sm text-primary hover:underline">
              관련 공지: {event.notice.title}
            </Link>
          )}
        </div>
        {isStaff && (
          <Link
            href={`/schedule/${event.id}/edit`}
            className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-canvas hover:text-ink"
          >
            수정
          </Link>
        )}
      </div>
    </li>
  );
}
