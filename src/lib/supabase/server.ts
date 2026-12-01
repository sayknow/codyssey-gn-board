import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * 요청 하나 안에서는 Supabase 클라이언트를 한 번만 만들어 재사용한다.
 * (페이지와 인증 헬퍼가 각자 만들면 쿠키 파싱이 중복된다. 클라이언트는 네트워크를
 *  쓰지 않으므로 요청 단위 캐시가 안전하다)
 */
export const createClient = cache(async () => {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // 서버 컴포넌트에서는 쿠키를 쓸 수 없음 → proxy가 세션을 갱신하므로 무시해도 됨
          }
        },
      },
    },
  );
});
