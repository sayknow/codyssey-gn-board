import Link from "next/link";
import { LinkPendingOverlay } from "@/components/ui/LinkPending";
import { CATEGORIES, CATEGORY_META } from "@/lib/constants";
import type { NoticeCategory } from "@/types/app";

function hrefFor(category?: NoticeCategory, q?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  const s = params.toString();
  return s ? `/notices?${s}` : "/notices";
}

export function NoticeFilters({
  category,
  q,
  isStaff,
}: {
  category?: NoticeCategory;
  q?: string;
  isStaff: boolean;
}) {
  const visible = CATEGORIES.filter((c) => isStaff || !CATEGORY_META[c].staffOnly);
  const tabs: { value?: NoticeCategory; label: string }[] = [
    { label: "전체" },
    ...visible.map((c) => ({ value: c, label: CATEGORY_META[c].label })),
  ];

  return (
    <div className="space-y-3">
      {/* JS 없이 동작하는 GET 검색 폼 */}
      <form action="/notices" role="search" className="flex gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <label htmlFor="q" className="sr-only">
          공지 검색
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="제목이나 내용으로 검색"
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2"
        />
        <button type="submit" className="rounded-md border border-line bg-surface px-4 py-2 font-medium hover:bg-canvas">
          검색
        </button>
      </form>

      <nav aria-label="카테고리" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-1.5 whitespace-nowrap">
          {tabs.map((tab) => {
            const active = tab.value === category;
            return (
              <li key={tab.label}>
                <Link
                  href={hrefFor(tab.value, q)}
                  aria-current={active ? "page" : undefined}
                  className={`relative block rounded-full px-3.5 py-1.5 text-sm font-medium transition-transform duration-100 active:scale-[0.97] ${
                    active ? "bg-ink text-white" : "bg-surface text-muted ring-1 ring-line hover:text-ink"
                  }`}
                >
                  {tab.label}
                  <LinkPendingOverlay className="ring-2 ring-inset ring-primary/35" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
