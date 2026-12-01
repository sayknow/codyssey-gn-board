import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/auth"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // 세션 토큰 갱신. createServerClient와 이 호출 사이에 다른 코드를 넣지 말 것.
  // getClaims()는 만료된 세션이면 먼저 갱신한 뒤, 비대칭 서명 키를 쓰는 프로젝트에서는
  // 캐시된 JWKS로 로컬 검증한다. getUser()처럼 내비게이션마다 Auth 서버로 왕복하지 않는다.
  // (여기서는 리다이렉트 판단용이라 sub 존재만 확인하고, 실제 권한 검증은 RSC의 requireMember()와 RLS가 한다)
  let isAuthenticated = false;
  try {
    const { data } = await supabase.auth.getClaims();
    isAuthenticated = Boolean(data?.claims?.sub);
  } catch {
    // 토큰이 손상됐거나 검증에 실패하면 미인증으로 취급(getUser()와 동일한 결과)
    isAuthenticated = false;
  }

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!isAuthenticated && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // 역할(pending/student/staff) 검사는 DB 조회가 필요해서 레이아웃에서 처리
  return response;
}
