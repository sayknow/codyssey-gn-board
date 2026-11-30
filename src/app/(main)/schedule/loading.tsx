// 일정 목록 이동 시 즉시 보이는 스켈레톤
export default function ScheduleLoading() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">일정을 불러오는 중이에요</span>

      <div className="flex items-end justify-between gap-4">
        <div className="h-8 w-16 animate-pulse rounded-md bg-line/60" />
        <div className="h-10 w-24 animate-pulse rounded-md bg-line/50" />
      </div>

      <div className="flex gap-1.5" aria-hidden>
        {[88, 72, 72].map((w, i) => (
          <div key={i} className="h-8 animate-pulse rounded-full bg-surface ring-1 ring-line" style={{ width: `${w}px` }} />
        ))}
      </div>

      <div className="space-y-6" aria-hidden>
        {[0, 1].map((d) => (
          <section key={d} className="grid gap-2 sm:grid-cols-[7.5rem_1fr] sm:gap-4">
            <div className="h-5 w-20 animate-pulse rounded bg-line/50 sm:mt-3" />
            <ul className="space-y-2">
              {[0, 1].map((i) => (
                <li key={i} className="rounded-lg border border-line bg-surface px-4 py-3">
                  <div className="h-4 w-32 animate-pulse rounded bg-line/40" />
                  <div className="mt-2 h-5 w-2/3 animate-pulse rounded bg-line/60" />
                  <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-line/30" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
