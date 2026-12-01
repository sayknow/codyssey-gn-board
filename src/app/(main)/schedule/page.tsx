import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { formatDateHeading, getTodayContext, kstDateKey } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import { EventItem } from "@/components/schedule/EventItem";
import { LinkPendingOverlay } from "@/components/ui/LinkPending";
import type { CalendarEvent } from "@/types/app";

type View = "upcoming" | "deadline" | "past";

const VIEWS: { value: View; label: string }[] = [
  { value: "upcoming", label: "다가오는 일정" },
  { value: "deadline", label: "마감만" },
  { value: "past", label: "지난 일정" },
];

const SELECT =
  "id, title, description, kind, location, audience, starts_at, ends_at, all_day, visibility, notice_id, notice:notices(id, title)";

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const raw = (await searchParams).view;
  const view: View = raw === "deadline" || raw === "past" ? raw : "upcoming";

  const { todayStart, todayKey, tomorrowKey } = getTodayContext();

  // or() 필터 안의 시각 값은 콜론·마침표가 있어 큰따옴표로 감쌈
  const t = `"${todayStart}"`;

  const supabase = await createClient();
  let query = supabase.from("events").select(SELECT);

  if (view === "past") {
    // 오늘 이전에 끝난 일정 (종료 없으면 시작 기준)
    query = query
      .lt("starts_at", todayStart)
      .or(`ends_at.is.null,ends_at.lt.${t}`)
      .order("starts_at", { ascending: false })
      .limit(50);
  } else {
    // 오늘 0시(KST) 이후 시작했거나, 아직 진행 중인 일정
    query = query.or(`starts_at.gte.${t},ends_at.gte.${t}`).order("starts_at", { ascending: true }).limit(100);
    if (view === "deadline") query = query.eq("kind", "deadline");
  }

  // 프로필 조회와 일정 조회를 동시에 출발(일정 쿼리는 프로필 값에 의존하지 않음)
  const [profile, eventsRes] = await Promise.all([requireMember(), query]);
  const isStaff = profile.role === "staff";

  const { data, error } = eventsRes;
  const events = (data ?? []) as unknown as CalendarEvent[];

  // 날짜별로 묶기. 진행 중인 여러 날 일정은 '오늘' 묶음에 표시
  const groups = new Map<string, CalendarEvent[]>();
  for (const e of events) {
    let key = kstDateKey(e.starts_at);
    if (view !== "past" && key < todayKey) key = todayKey;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }

  const dayLabel = (key: string) => (key === todayKey ? "오늘" : key === tomorrowKey ? "내일" : null);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">일정</h1>
        {isStaff && (
          <Link href="/schedule/new" className="rounded-md bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-strong">
            일정 등록
          </Link>
        )}
      </div>

      <nav aria-label="일정 보기" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-1.5 whitespace-nowrap">
          {VIEWS.map((v) => {
            const active = v.value === view;
            return (
              <li key={v.value}>
                <Link
                  href={v.value === "upcoming" ? "/schedule" : `/schedule?view=${v.value}`}
                  aria-current={active ? "page" : undefined}
                  className={`relative block rounded-full px-3.5 py-1.5 text-sm font-medium transition-transform duration-100 active:scale-[0.97] ${
                    active ? "bg-ink text-white" : "bg-surface text-muted ring-1 ring-line hover:text-ink"
                  }`}
                >
                  {v.label}
                  <LinkPendingOverlay className="ring-2 ring-inset ring-primary/35" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          일정을 불러오지 못했어요. 새로고침해 주세요.
        </p>
      )}

      {!error && events.length === 0 && (
        <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
          <p className="text-muted">
            {view === "past"
              ? "지난 일정이 없어요."
              : view === "deadline"
                ? "다가오는 마감이 없어요."
                : "다가오는 일정이 없어요."}
          </p>
          {isStaff && view !== "past" && (
            <Link href="/schedule/new" className="mt-4 inline-block rounded-md bg-primary px-4 py-2 font-semibold text-white">
              일정 등록
            </Link>
          )}
        </div>
      )}

      <div className="space-y-6">
        {[...groups.entries()].map(([key, items]) => {
          const special = dayLabel(key);
          return (
            <section key={key} aria-labelledby={`day-${key}`} className="grid gap-2 sm:grid-cols-[7.5rem_1fr] sm:gap-4">
              <h2 id={`day-${key}`} className="sm:pt-3">
                {special && <span className="mr-1.5 font-bold text-primary sm:mr-0 sm:block">{special}</span>}
                <span className={`text-sm ${special ? "text-muted" : "font-semibold"}`}>{formatDateHeading(key)}</span>
              </h2>
              <ul className="space-y-2">
                {items.map((e) => (
                  <EventItem key={e.id} event={e} isStaff={isStaff} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
