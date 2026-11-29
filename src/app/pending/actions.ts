"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/types/app";

export async function updateDisplayName(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("display_name") ?? "").trim();
  if (name.length < 1 || name.length > 30) {
    return { error: "이름은 1~30자로 입력해 주세요." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 만료됐어요. 다시 로그인해 주세요." };

  // RLS + 컬럼 권한으로 본인의 display_name만 수정됨
  const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", user.id);
  if (error) return { error: "이름을 저장하지 못했어요. 다시 시도해 주세요." };

  revalidatePath("/pending");
  return {};
}
