"use client";

import { useActionState } from "react";
import { updateMemberName } from "@/app/(main)/admin/users/actions";

/** 운영진이 회원의 표시 이름을 보정하는 폼 (오타·동명이인 정리) */
export function UserNameForm({ userId, displayName }: { userId: string; displayName: string }) {
  const [state, formAction, pending] = useActionState(updateMemberName.bind(null, userId), undefined);

  return (
    <details className="w-full">
      <summary className="cursor-pointer text-sm text-muted hover:text-ink">이름 보정</summary>
      <form action={formAction} className="mt-2 flex flex-wrap items-center gap-2">
        <input
          name="display_name"
          defaultValue={displayName}
          maxLength={30}
          required
          aria-label="표시 이름"
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-1.5 text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-canvas disabled:opacity-60"
        >
          {pending ? "저장 중…" : "이름 저장"}
        </button>
        {state?.error && (
          <p role="alert" className="w-full text-xs leading-snug text-danger">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="w-full text-xs text-cat-schedule">
            저장했어요.
          </p>
        )}
      </form>
    </details>
  );
}
