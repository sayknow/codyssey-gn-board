import Link from "next/link";
import type { NoticeCategory } from "@/types/app";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  category?: NoticeCategory;
  q?: string;
};

function hrefFor(page: number, category?: NoticeCategory, q?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const s = params.toString();
  return s ? `/notices?${s}` : "/notices";
}

/** 검색어·카테고리를 유지한 채 페이지를 넘기는 링크 (JS 없이 동작) */
export function NoticePagination({ page, totalPages, total, category, q }: Props) {
  const prev = page > 1 ? page - 1 : null;
  const next = page < totalPages ? page + 1 : null;
  const linkClass = "rounded-md border border-line bg-surface px-3 py-1.5 font-medium hover:bg-canvas";
  const disabledClass = "rounded-md border border-line px-3 py-1.5 text-muted/60";

  return (
    <nav aria-label="공지 페이지" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
      <span className="text-muted tabular-nums">전체 {total}건</span>
      <div className="flex items-center gap-2">
        {prev ? (
          <Link href={hrefFor(prev, category, q)} rel="prev" className={linkClass}>
            이전
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            이전
          </span>
        )}
        <span aria-current="page" className="px-1 tabular-nums">
          <span className="font-semibold">{page}</span>
          <span className="text-muted"> / {totalPages}</span>
        </span>
        {next ? (
          <Link href={hrefFor(next, category, q)} rel="next" className={linkClass}>
            다음
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            다음
          </span>
        )}
      </div>
    </nav>
  );
}
