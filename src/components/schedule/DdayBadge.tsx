import { ddayLabel } from "@/lib/date";

/** 마감이 가까울수록 진하게: 오늘·내일은 빨강, 3일 이내는 핀 색 */
export function DdayBadge({ days }: { days: number }) {
  const tone =
    days < 0
      ? "bg-canvas text-muted"
      : days <= 1
        ? "bg-danger text-white"
        : days <= 3
          ? "bg-pin text-ink"
          : "bg-danger/10 text-danger";
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-bold tabular-nums ${tone}`}>{ddayLabel(days)}</span>
  );
}
