"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { EventKind, FormState } from "@/types/app";

export type EventFormDefaults = {
  title?: string;
  description?: string;
  kind?: EventKind;
  location?: string | null;
  audience?: string | null;
  all_day?: boolean;
  start_date?: string;
  start_time?: string;
  end_date?: string;
  end_time?: string;
  staff_only?: boolean;
  notice_id?: number | null;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults: EventFormDefaults;
  notices: { id: number; title: string }[];
  submitLabel: string;
};

const input = "mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2";

export function EventForm({ action, defaults, notices, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [kind, setKind] = useState<EventKind>(defaults.kind ?? "event");
  const [allDay, setAllDay] = useState(defaults.all_day ?? false);
  const isDeadline = kind === "deadline";

  return (
    <form action={formAction} className="space-y-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <fieldset>
        <legend className="text-sm font-medium">종류</legend>
        <div className="mt-2 flex gap-2">
          {(
            [
              { value: "event", label: "일정", hint: "특강, 회의, 행사처럼 시간이 정해진 일" },
              { value: "deadline", label: "마감", hint: "과제 제출, 신청 기한처럼 D-day가 필요한 일" },
            ] as const
          ).map((opt) => (
            <label key={opt.value} className="flex-1 cursor-pointer">
              <input
                type="radio"
                name="kind"
                value={opt.value}
                checked={kind === opt.value}
                onChange={() => setKind(opt.value)}
                className="peer sr-only"
              />
              <span className="block h-full rounded-lg px-4 py-3 ring-1 ring-line peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                <span className="font-semibold">{opt.label}</span>
                <span className="mt-0.5 block text-sm text-muted">{opt.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="title" className="text-sm font-medium">
          제목
        </label>
        <input id="title" name="title" required maxLength={200} defaultValue={defaults.title} className={`${input} text-lg font-semibold`} />
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{isDeadline ? "마감 시점" : "날짜와 시간"}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="all_day" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="size-4 accent-primary" />
          {isDeadline ? "날짜만 정하기 (시각 없음)" : "종일"}
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="start_date" className="text-sm text-muted">
              {isDeadline ? "마감 날짜" : "시작 날짜"}
            </label>
            <input id="start_date" name="start_date" type="date" required defaultValue={defaults.start_date} className={input} />
          </div>
          {!allDay && (
            <div>
              <label htmlFor="start_time" className="text-sm text-muted">
                {isDeadline ? "마감 시각" : "시작 시각"}
              </label>
              <input id="start_time" name="start_time" type="time" required defaultValue={defaults.start_time} className={input} />
            </div>
          )}
        </div>
        {!isDeadline && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="end_date" className="text-sm text-muted">
                종료 날짜 <span className="text-xs">(여러 날일 때만)</span>
              </label>
              <input id="end_date" name="end_date" type="date" defaultValue={defaults.end_date} className={input} />
            </div>
            {!allDay && (
              <div>
                <label htmlFor="end_time" className="text-sm text-muted">
                  종료 시각 <span className="text-xs">(선택)</span>
                </label>
                <input id="end_time" name="end_time" type="time" defaultValue={defaults.end_time} className={input} />
              </div>
            )}
          </div>
        )}
        <p className="text-xs text-muted">모든 시간은 한국 시간 기준이에요.</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="location" className="text-sm font-medium">
            장소
          </label>
          <input id="location" name="location" defaultValue={defaults.location ?? ""} placeholder="예: 5공학관 클러스터실" className={input} />
        </div>
        <div>
          <label htmlFor="audience" className="text-sm font-medium">
            대상
          </label>
          <input id="audience" name="audience" defaultValue={defaults.audience ?? ""} placeholder="예: 전체 교육생" className={input} />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-medium">
          설명 <span className="font-normal text-muted">(선택)</span>
        </label>
        <textarea id="description" name="description" rows={4} defaultValue={defaults.description} className={`${input} leading-relaxed`} />
      </div>

      <div>
        <label htmlFor="notice_id" className="text-sm font-medium">
          관련 공지 <span className="font-normal text-muted">(선택)</span>
        </label>
        <select id="notice_id" name="notice_id" defaultValue={defaults.notice_id ?? ""} className={input}>
          <option value="">연결 안 함</option>
          {notices.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
      </div>

      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="staff_only" defaultChecked={defaults.staff_only} className="mt-1 size-4 accent-cat-staff" />
        <span>
          <span className="font-medium">운영진만 보기</span>
          <span className="block text-sm text-muted">교육생 일정 보드에는 보이지 않아요.</span>
        </span>
      </label>

      {state?.error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}

      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Link href="/schedule" className="rounded-md px-4 py-2 font-medium text-muted hover:bg-canvas hover:text-ink">
          취소
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-primary px-5 py-2 font-semibold text-white hover:bg-primary-strong disabled:opacity-60"
        >
          {pending ? "저장 중…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
