import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/app";

/** 쿠키 세션에서 확인한 로그인 사용자 */
export type SessionUser = {
  id: string;
  email: string | null;
};

/**
 * 액세스 토큰(JWT)을 프로젝트 JWKS 공개키로 로컬 검증해 사용자 id만 얻는다.
 *
 * getUser()는 페이지 이동마다 Auth 서버로 네트워크 왕복을 하므로, 화면 전환마다
 * 100ms 안팎의 고정 지연이 붙었다. getClaims()는 비대칭 서명 키(ES256/RS256)를 쓰는
 * 프로젝트에서 JWKS를 메모리에 캐시해 두고 서명만 로컬에서 확인하므로 왕복이 없다.
 * (프로젝트가 레거시 HS256 시크릿을 쓰면 내부적으로 getUser()로 폴백하므로 동작은 같다)
 *
 * 토큰 만료 시 세션 갱신은 proxy.ts(미들웨어)가 먼저 처리한다. 여기서는 만료된
 * 쿠키를 못 믿을 뿐, 권한 판단은 RLS가 하고 역할은 profiles에서 다시 읽는다.
 */
export const getUserId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  try {
    const { data, error } = await supabase.auth.getClaims();
    const sub = data?.claims?.sub;
    if (error || typeof sub !== "string" || !sub) return null;
    return sub;
  } catch {
    // 토큰이 손상됐거나 서명 검증에 실패하면 미인증으로 취급
    return null;
  }
});

// 같은 요청 안에서는 한 번만 조회
export const getSession = cache(async (): Promise<{ user: SessionUser | null; profile: Profile | null }> => {
  const userId = await getUserId();
  if (!userId) return { user: null, profile: null };

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, role, staff_type")
    .eq("id", userId)
    .maybeSingle();

  return { user: { id: userId, email: null }, profile: data as Profile | null };
});

/** 승인된 회원(교육생·운영진)만 통과. UI 분기용이며 실제 권한은 RLS가 지킴 */
export async function requireMember(): Promise<Profile> {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (!profile || profile.role === "pending") redirect("/pending");
  return profile;
}

export async function requireStaff(): Promise<Profile> {
  const profile = await requireMember();
  if (profile.role !== "staff") redirect("/notices");
  return profile;
}
