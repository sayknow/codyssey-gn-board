// 회원 관리 이동 시 즉시 보이는 스켈레톤
export default function AdminUsersLoading() {
  return (
    <div className="space-y-7" role="status" aria-live="polite">
      <span className="sr-only">회원 목록을 불러오는 중이에요</span>

      <div aria-hidden>
        <div className="h-8 w-32 animate-pulse rounded-md bg-line/60" />
        <div className="mt-2 h-4 w-full animate-pulse rounded bg-line/40" />
        <div className="mt-1.5 h-4 w-2/3 animate-pulse rounded bg-line/40" />
      </div>

      <div className="h-11 w-full animate-pulse rounded-lg bg-surface ring-1 ring-line" aria-hidden />

      <div className="space-y-2" aria-hidden>
        <div className="h-6 w-28 animate-pulse rounded bg-line/60" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2.5 rounded-lg border border-line bg-surface px-4 py-3">
            <div className="h-5 w-40 animate-pulse rounded bg-line/60" />
            <div className="h-3.5 w-64 animate-pulse rounded bg-line/30" />
            <div className="flex gap-2">
              <div className="h-8 w-28 animate-pulse rounded-md bg-line/40" />
              <div className="h-8 w-24 animate-pulse rounded-md bg-line/30" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
