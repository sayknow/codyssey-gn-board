"use client";

import { useActionState } from "react";
import { toggleAck } from "@/app/(main)/notices/[id]/actions";

/** 교육생용 '확인했어요' 버튼. 레이트 리밋·권한 실패도 화면에 보여 줍니다 */
export function AckSection({ noticeId, readAtLabel }: { noticeId: number; readAtLabel: string | null }) {
  const [ackState, ackAction, ackPending] = useActionState(toggleAck.bind(null, noticeId, true), undefined);
  const [unackState, unackAction, unackPending] = useActionState(toggleAck.bind(null, noticeId, false), undefined);

  if (readAtLabel) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cat-schedule/30 bg-cat-schedule/5 px-5 py-4">
        <p className="flex items-center gap-2 font-medium text-cat-schedule">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
            <path d="M10 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm4.1 6.4-4.8 5.3a.9.9 0 0 1-1.3 0L5.9 11a.9.9 0 1 1 1.3-1.3l1.4 1.5 4.2-4.6a.9.9 0 0 1 1.3 1.3Z" />
          </svg>
          확인했어요
          <span className="text-sm font-normal text-muted">{readAtLabel}</span>
        </p>
        <form action={unackAction} className="text-right">
          <button
            type="submit"
            disabled={unackPending}
            className="text-sm text-muted hover:text-ink hover:underline disabled:opacity-60"
          >
            {unackPending ? "취소 중…" : "확인 취소"}
          </button>
          {unackState?.error && (
            <p role="alert" className="mt-1 text-xs leading-snug text-danger">
              {unackState.error}
            </p>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-5 py-4">
      <p className="text-sm leading-relaxed">
        운영진이 확인 여부를 보고 있어요. 내용을 읽었다면 눌러 주세요.
      </p>
      <form action={ackAction} className="text-right">
        <button
          type="submit"
          disabled={ackPending}
          className="rounded-md bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-strong disabled:opacity-60"
        >
          {ackPending ? "저장 중…" : "확인했어요"}
        </button>
        {ackState?.error && (
          <p role="alert" className="mt-1 max-w-56 text-xs leading-snug text-danger">
            {ackState.error}
          </p>
        )}
      </form>
    </div>
  );
}
