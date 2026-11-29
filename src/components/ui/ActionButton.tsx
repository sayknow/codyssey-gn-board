"use client";

import { useActionState } from "react";
import type { FormState } from "@/types/app";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  label: string;
  pendingText?: string;
  className?: string;
  formClassName?: string;
  errorClassName?: string;
  confirmMessage?: string;
};

/**
 * 서버 액션 버튼 한 개짜리 폼.
 * 제출 중 표시와 확인창을 담당하고, 액션이 돌려준 에러를 버튼 아래에 보여 줍니다.
 * (예전에는 RLS 실패·네트워크 오류가 화면에서 조용히 사라졌습니다)
 */
export function ActionButton({
  action,
  label,
  pendingText,
  className = "",
  formClassName = "",
  errorClassName = "",
  confirmMessage,
}: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form
      action={formAction}
      className={formClassName}
      onSubmit={(e) => {
        if (confirmMessage && !confirm(confirmMessage)) e.preventDefault();
      }}
    >
      <button type="submit" disabled={pending} className={`disabled:opacity-60 ${className}`}>
        {pending ? (pendingText ?? label) : label}
      </button>
      {state?.error && (
        <p role="alert" className={`mt-1 text-xs leading-snug text-danger ${errorClassName}`}>
          {state.error}
        </p>
      )}
    </form>
  );
}
