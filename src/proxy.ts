// Next.js 16 기준 파일명/함수명입니다.
// Next.js 15라면 파일명을 middleware.ts로, 함수명을 middleware로 바꾸세요.
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
