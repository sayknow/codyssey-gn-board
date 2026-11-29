"use client";

import { useActionState } from "react";
import { updateDisplayName } from "./actions";

export function NameForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState(updateDisplayName, undefined);

  return (
    <form action={action} className="mt-5">
      <label htmlFor="display_name" className="text-sm font-medium">
        운영진이 알아볼 수 있는 실명
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="display_name"
          name="display_name"
          defaultValue={defaultName}
          maxLength={30}
          required
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-primary-strong disabled:opacity-60"
        >
          {pending ? "저장 중…" : "이름 저장"}
        </button>
      </div>
      {state?.error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state && !state.error && <p className="mt-2 text-sm text-cat-schedule">이름을 저장했어요.</p>}
    </form>
  );
}
