"use client";

import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
};

/** 서버 액션 폼 안에서 제출 중 상태를 보여 주는 버튼 */
export function SubmitButton({ children, pendingText, className = "" }: Props) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={`disabled:opacity-60 ${className}`}>
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
