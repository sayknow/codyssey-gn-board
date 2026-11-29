"use client";

import { useState } from "react";

/** 미확인자 이름을 복사해 디스코드에서 바로 안내할 수 있게 함 */
export function CopyNamesButton({ names }: { names: string[] }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(names.join(", "));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("복사하지 못했어요. 이름을 직접 선택해 복사해 주세요.");
    }
  }

  return (
    <button type="button" onClick={copy} className="text-sm font-medium text-primary hover:underline">
      {copied ? "복사했어요" : "이름 복사"}
    </button>
  );
}
