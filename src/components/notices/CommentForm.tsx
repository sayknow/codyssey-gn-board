"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/types/app";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  placeholder: string;
  submitLabel: string;
  compact?: boolean;
};

export function CommentForm({ action, placeholder, submitLabel, compact = false }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [text, setText] = useState("");
  const [clearedAt, setClearedAt] = useState<number | undefined>();

  // 성공했을 때만 입력창을 비움 (실패하면 쓰던 내용 유지). 렌더 중 상태 조정 패턴
  if (state?.ok && state.ok !== clearedAt) {
    setClearedAt(state.ok);
    setText("");
  }

  return (
    <form action={formAction} className="space-y-2">
      <textarea
        name="body"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={compact ? 2 : 3}
        maxLength={2000}
        required
        aria-label={placeholder}
        placeholder={placeholder}
        className="w-full rounded-md border border-line bg-surface px-3 py-2 leading-relaxed"
      />
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending || !text.trim()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-50"
        >
          {pending ? "남기는 중…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
