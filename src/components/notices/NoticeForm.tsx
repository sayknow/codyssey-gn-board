"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CATEGORIES, CATEGORY_META } from "@/lib/constants";
import type { FormState, Notice, NoticeCategory } from "@/types/app";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  defaults?: Partial<Notice>;
  submitLabel: string;
  cancelHref: string;
};

export function NoticeForm({ action, defaults, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [category, setCategory] = useState<NoticeCategory>(defaults?.category ?? "schedule");
  const forcedStaffOnly = category === "staff_internal";

  return (
    <form action={formAction} className="space-y-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <fieldset>
        <legend className="text-sm font-medium">카테고리</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label key={c} className="cursor-pointer">
              <input
                type="radio"
                name="category"
                value={c}
                checked={category === c}
                onChange={() => setCategory(c)}
                className="peer sr-only"
              />
              <span className="block rounded-full px-3.5 py-1.5 text-sm font-medium text-muted ring-1 ring-line peer-checked:bg-ink peer-checked:text-white peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                {CATEGORY_META[c].label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="title" className="text-sm font-medium">
          제목
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={200}
          defaultValue={defaults?.title}
          className="mt-1.5 w-full rounded-md border border-line px-3 py-2 text-lg font-semibold"
        />
      </div>

      <div>
        <label htmlFor="body" className="text-sm font-medium">
          내용
        </label>
        <textarea
          id="body"
          name="body"
          rows={12}
          defaultValue={defaults?.body}
          placeholder="장소, 대상, 마감 시각처럼 교육생이 다시 물어볼 만한 내용을 함께 적어 주세요."
          className="mt-1.5 w-full rounded-md border border-line px-3 py-2 leading-relaxed"
        />
      </div>

      <fieldset className="space-y-2.5">
        <legend className="sr-only">게시 옵션</legend>
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="is_pinned" defaultChecked={defaults?.is_pinned} className="mt-1 size-4 accent-pin" />
          <span>
            <span className="font-medium">상단에 고정</span>
            <span className="block text-sm text-muted">목록 맨 위에 계속 보여요.</span>
          </span>
        </label>
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="requires_ack" defaultChecked={defaults?.requires_ack} className="mt-1 size-4 accent-primary" />
          <span>
            <span className="font-medium">확인 요청</span>
            <span className="block text-sm text-muted">교육생에게 ‘확인했어요’ 버튼이 보이고, 누가 확인했는지 볼 수 있어요.</span>
          </span>
        </label>
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            name="staff_only"
            key={forcedStaffOnly ? "forced" : "free"}
            defaultChecked={forcedStaffOnly || defaults?.visibility === "staff"}
            disabled={forcedStaffOnly}
            className="mt-1 size-4 accent-cat-staff"
          />
          <span>
            <span className="font-medium">운영진만 보기</span>
            <span className="block text-sm text-muted">
              {forcedStaffOnly ? "‘운영진 내부’ 공지는 항상 운영진만 볼 수 있어요." : "교육생에게는 보이지 않아요."}
            </span>
          </span>
        </label>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}

      <div className="flex justify-end gap-2 border-t border-line pt-5">
        <Link href={cancelHref} className="rounded-md px-4 py-2 font-medium text-muted hover:bg-canvas hover:text-ink">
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
