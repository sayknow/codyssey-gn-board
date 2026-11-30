// 공지 상세 이동 시 즉시 보이는 스켈레톤
export default function NoticeDetailLoading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">공지를 불러오는 중이에요</span>

      <div className="h-5 w-24 animate-pulse rounded bg-line/50" aria-hidden />

      <article className="rounded-xl border border-line bg-surface p-5 sm:p-7" aria-hidden>
        <div className="flex gap-1.5">
          <div className="h-5 w-14 animate-pulse rounded bg-line/50" />
        </div>
        <div className="mt-3 h-7 w-4/5 animate-pulse rounded-md bg-line/60" />
        <div className="mt-3 flex gap-2">
          <div className="h-4 w-16 animate-pulse rounded bg-line/40" />
          <div className="h-4 w-32 animate-pulse rounded bg-line/40" />
        </div>
        <div className="mt-6 space-y-2.5 border-t border-line pt-6">
          {[100, 92, 96, 88, 60].map((w, i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-line/40" style={{ width: `${w}%` }} />
          ))}
        </div>
      </article>

      <div className="rounded-xl border border-line bg-surface p-5" aria-hidden>
        <div className="h-5 w-20 animate-pulse rounded bg-line/50" />
        <div className="mt-3 h-16 w-full animate-pulse rounded-md bg-line/30" />
      </div>
    </div>
  );
}
