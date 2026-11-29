"use client";

import { SubmitButton } from "./SubmitButton";

type Props = {
  action: () => Promise<void>;
  message: string;
  label?: string;
  className?: string;
};

export function ConfirmDeleteForm({ action, message, label = "삭제", className = "" }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      <SubmitButton pendingText="삭제 중…" className={`text-danger hover:underline ${className}`}>
        {label}
      </SubmitButton>
    </form>
  );
}
