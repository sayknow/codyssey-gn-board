"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Supabase 지연·일시정지 같은 장애에서 흰 화면 대신 안내를 보여 줍니다 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-7 text-center">
        <h1 className="text-xl font-bold">화면을 불러오지 못했어요</h1>
        <p className="mt-2 leading-relaxed text-muted">
          잠시 후 다시 시도해 주세요. 계속 안 되면 운영진에게 알려 주세요. (서버가 잠시 멈춰 있을 수 있어요)
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-strong"
          >
            다시 시도
          </button>
          <Link href="/notices" className="rounded-md border border-line px-4 py-2 font-medium hover:bg-canvas">
            공지로
          </Link>
        </div>
        {error.digest && <p className="mt-4 text-xs text-muted">오류 코드: {error.digest}</p>}
      </div>
    </main>
  );
}
