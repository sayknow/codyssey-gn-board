import { formatDateTime } from "@/lib/date";
import type { ReadStatusRow } from "@/types/app";
import { CopyNamesButton } from "./CopyNamesButton";

/** 운영진용 확인/미확인 현황 */
export function ReadStatusPanel({ rows }: { rows: ReadStatusRow[] }) {
  const done = rows.filter((r) => r.read_at);
  const waiting = rows.filter((r) => !r.read_at);
  const total = rows.length;
  const percent = total ? Math.round((done.length / total) * 100) : 0;

  return (
    <section aria-labelledby="read-status-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="read-status-heading" className="font-bold">
          확인 현황
        </h2>
        <p className="tabular-nums">
          <span className="text-2xl font-bold">{done.length}</span>
          <span className="text-muted"> / {total}명</span>
        </p>
      </div>

      {total === 0 ? (
        <p className="mt-3 text-sm text-muted">승인된 교육생이 아직 없어요.</p>
      ) : (
        <>
          <div
            role="progressbar"
            aria-label="확인한 교육생 비율"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-2 overflow-hidden rounded-full bg-canvas"
          >
            <div className="h-full rounded-full bg-cat-schedule" style={{ width: `${percent}%` }} />
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-danger">미확인 {waiting.length}명</h3>
                {waiting.length > 0 && <CopyNamesButton names={waiting.map((r) => r.display_name)} />}
              </div>
              {waiting.length === 0 ? (
                <p className="mt-2 text-sm text-muted">모두 확인했어요.</p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {waiting.map((r) => (
                    <li key={r.user_id} className="rounded-md bg-danger/8 px-2 py-1 text-sm">
                      {r.display_name}
                      {r.discord_username && <span className="ml-1 text-xs text-muted">@{r.discord_username}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-cat-schedule">확인 {done.length}명</h3>
              {done.length === 0 ? (
                <p className="mt-2 text-sm text-muted">아직 확인한 교육생이 없어요.</p>
              ) : (
                <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1 text-sm">
                  {done.map((r) => (
                    <li key={r.user_id} className="flex justify-between gap-3">
                      <span className="min-w-0">
                        {r.display_name}
                        {r.discord_username && <span className="ml-1 text-xs text-muted">@{r.discord_username}</span>}
                      </span>
                      <span className="shrink-0 text-muted tabular-nums">{formatDateTime(r.read_at!)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
