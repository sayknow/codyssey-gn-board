// 공지 목록 이동 시 즉시 보이는 스켈레톤 (서버 응답을 기다리는 동안 표시)
export default function NoticesLoading() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">공지를 불러오는 중이에요</span>

      <div className="flex items-end justify-between gap-4">
        <div className="h-8 w-16 animate-pulse rounded-md bg-line/60" />
        <div className="h-10 w-24 animate-pulse rounded-md bg-line/50" />
      </div>

      <div className="space-y-3" aria-hidden>
        <div className="flex gap-2">
          <div className="h-10 flex-1 animate-pulse rounded-md border border-line bg-surface" />
          <div className="h-10 w-16 animate-pulse rounded-md border border-line bg-surface" />
        </div>
        <div className="flex gap-1.5">
          {[56, 64, 48, 72, 60].map((w, i) => (
            <div key={i} className="h-8 animate-pulse rounded-full bg-surface ring-1 ring-line" style={{ width: `${w}px` }} />
          ))}
        </div>
      </div>

      <ul className="space-y-2" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className="rounded-lg border border-line border-l-4 border-l-line bg-surface px-4 py-3.5">
            <div className="flex gap-1.5">
              <div className="h-5 w-14 animate-pulse rounded bg-line/50" />
            </div>
            <div className="mt-2 h-5 w-3/5 animate-pulse rounded bg-line/60" />
            <div className="mt-2 h-4 w-full animate-pulse rounded bg-line/40" />
            <div className="mt-1.5 h-4 w-2/3 animate-pulse rounded bg-line/40" />
            <div className="mt-2.5 h-3.5 w-40 animate-pulse rounded bg-line/30" />
          </li>
        ))}
      </ul>
    </div>
  );
}
