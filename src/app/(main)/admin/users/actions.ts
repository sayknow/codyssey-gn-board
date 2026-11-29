"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { dbErrorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import type { FormState, StaffType, UserRole } from "@/types/app";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES: UserRole[] = ["pending", "student", "staff"];
const STAFF_TYPES: StaffType[] = ["TP", "PM", "FT"];

function uuidOf(value: string) {
  return UUID_RE.test(value) ? value : null;
}

/** 역할 변경은 RLS가 아니라 정의자(definer) RPC로만 가능 (본인 승격 차단) */
async function applyRole(userId: string, role: UserRole, staffType: StaffType | null): Promise<FormState> {
  await requireStaff();
  if (!uuidOf(userId)) return { error: "회원을 찾지 못했어요. 새로고침해 주세요." };
  if (role === "staff" && !staffType) return { error: "운영진 소속(TP / PM / FT)을 선택해 주세요." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_role", {
    p_user: userId,
    p_role: role,
    p_staff_type: role === "staff" ? staffType : null,
  });
  if (error) return { error: dbErrorMessage(error, "역할을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.") };

  revalidatePath("/admin/users");
  revalidatePath("/notices");
  return { ok: Date.now() };
}

/** 역할·소속 선택 폼 */
export async function setUserRole(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  const role = String(formData.get("role") ?? "") as UserRole;
  const staffType = String(formData.get("staff_type") ?? "") as StaffType | "";

  if (!ROLES.includes(role)) return { error: "역할을 선택해 주세요." };
  if (role === "staff" && !STAFF_TYPES.includes(staffType as StaffType)) {
    return { error: "운영진 소속(TP / PM / FT)을 선택해 주세요." };
  }

  return applyRole(userId, role, role === "staff" ? (staffType as StaffType) : null);
}

/** 대기 중인 회원을 한 번에 교육생으로 승인 */
export async function approveAsStudent(userId: string, _prev: FormState, _formData: FormData): Promise<FormState> {
  return applyRole(userId, "student", null);
}

/** 운영진이 실명 오타·동명이인을 정리할 때 쓰는 이름 보정 (본인 승인 후에는 본인이 못 바꿈) */
export async function updateMemberName(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  if (!uuidOf(userId)) return { error: "회원을 찾지 못했어요. 새로고침해 주세요." };

  const name = String(formData.get("display_name") ?? "").trim();
  if (name.length < 1 || name.length > 30) return { error: "이름은 1~30자로 입력해 주세요." };

  const supabase = await createClient();
  // RLS(운영진 이름 보정) + display_name 컬럼 권한으로만 저장됨
  const { data, error } = await supabase.from("profiles").update({ display_name: name }).eq("id", userId).select("id");
  if (error || !data?.length) {
    return { error: dbErrorMessage(error, "이름을 저장하지 못했어요. 권한을 확인해 주세요.") };
  }

  revalidatePath("/admin/users");
  revalidatePath("/notices");
  return { ok: Date.now() };
}
