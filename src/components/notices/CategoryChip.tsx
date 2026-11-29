import { CATEGORY_META } from "@/lib/constants";
import type { NoticeCategory } from "@/types/app";

export function CategoryChip({ category }: { category: NoticeCategory }) {
  const meta = CATEGORY_META[category];
  return <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${meta.chip}`}>{meta.label}</span>;
}
