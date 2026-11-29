import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/app";

// 같은 요청 안에서는 한 번만 조회
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, profile: null };

  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, role, staff_type")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile: data as Profile | null };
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
