"use client";

import type { ReactNode } from "react";
import { useLinkStatus } from "next/link";

/**
 * <Link> 안쪽에서만 쓸 수 있는 즉시 반응 표시.
 * useLinkStatus().pending은 그 링크를 눌러 이동이 진행 중일 때 true가 된다(서버 렌더에서는 false).
 */

/** 글자 링크: 누른 링크의 글자를 즉시 흐리게 해 "눌렸다"는 반응을 준다 */
export function LinkPendingLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span className={`inline-flex items-center gap-1 transition-opacity duration-150 ${pending ? "opacity-50" : ""}`}>
      {children}
    </span>
  );
}

/** 카드·칩처럼 배경이 있는 링크: 부모 Link에 relative가 필요하다. 이동 중이면 살짝 덮어 눌린 느낌을 준다 */
export function LinkPendingOverlay({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-150 ${
        pending ? "opacity-100" : "opacity-0"
      } ${className}`}
    />
  );
}
