import type { NoticeCategory } from "@/types/app";

type CategoryMeta = {
  label: string;
  chip: string; // 카테고리 라벨 색
  edge: string; // 카드 왼쪽 색 띠
  staffOnly?: boolean;
};

// Tailwind가 클래스를 인식하도록 전체 클래스 문자열로 둡니다.
export const CATEGORY_META: Record<NoticeCategory, CategoryMeta> = {
  schedule: { label: "일정", chip: "text-cat-schedule bg-cat-schedule/10", edge: "border-l-cat-schedule" },
  assignment: { label: "과제·동료평가", chip: "text-cat-assignment bg-cat-assignment/10", edge: "border-l-cat-assignment" },
  admin: { label: "장학금·행정", chip: "text-cat-admin bg-cat-admin/10", edge: "border-l-cat-admin" },
  staff_internal: { label: "운영진 내부", chip: "text-cat-staff bg-cat-staff/10", edge: "border-l-cat-staff", staffOnly: true },
};

export const CATEGORIES = Object.keys(CATEGORY_META) as NoticeCategory[];

export function isCategory(value: unknown): value is NoticeCategory {
  return typeof value === "string" && (CATEGORIES as string[]).includes(value);
}
