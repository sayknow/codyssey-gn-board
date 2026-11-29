"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { isCategory } from "@/lib/constants";
import { dbErrorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import type { FormState, NoticeCategory, Visibility } from "@/types/app";

type NoticeInput = {
  title: string;
  body: string;
  category: NoticeCategory;
  visibility: Visibility;
  is_pinned: boolean;
  requires_ack: boolean;
};

function parseNotice(formData: FormData): { data: NoticeInput } | { error: string } {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = formData.get("category");

  if (!title) return { error: "제목을 입력해 주세요." };
  if (title.length > 200) return { error: "제목은 200자 이내로 입력해 주세요." };
  if (!isCategory(category)) return { error: "카테고리를 선택해 주세요." };

  // '운영진 내부'는 항상 운영진 전용 (DB CHECK 제약과 동일)
  const staffOnly = category === "staff_internal" || formData.get("staff_only") === "on";

  return {
    data: {
      title,
      body,
      category,
      visibility: staffOnly ? "staff" : "public",
      is_pinned: formData.get("is_pinned") === "on",
      requires_ack: formData.get("requires_ack") === "on",
    },
  };
}

export async function createNotice(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  const parsed = parseNotice(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  // author_id는 DB 기본값 auth.uid()로 채워짐
  const { data, error } = await supabase.from("notices").insert(parsed.data).select("id").single();
  if (error || !data) return { error: "공지를 게시하지 못했어요. 잠시 후 다시 시도해 주세요." };

  revalidatePath("/notices");
  redirect(`/notices/${data.id}`);
}

export async function updateNotice(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  const parsed = parseNotice(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  // RLS에 막히면 에러 대신 0행이 반환되므로 select로 확인
  const { data, error } = await supabase.from("notices").update(parsed.data).eq("id", id).select("id");
  if (error || !data?.length) return { error: "공지를 수정하지 못했어요. 권한이나 공지 상태를 확인해 주세요." };

  revalidatePath("/notices");
  revalidatePath(`/notices/${id}`);
  redirect(`/notices/${id}`);
}

export async function togglePin(id: number, next: boolean, _prev: FormState, _formData: FormData): Promise<FormState> {
  await requireStaff();
  const supabase = await createClient();
  // RLS에 막히면 에러 없이 0행이므로 select로 실제 반영 여부를 확인
  const { data, error } = await supabase.from("notices").update({ is_pinned: next }).eq("id", id).select("id");
  if (error || !data?.length) {
    return { error: dbErrorMessage(error, "고정 상태를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.") };
  }
  revalidatePath("/notices");
  revalidatePath(`/notices/${id}`);
  return { ok: Date.now() };
}

export async function deleteNotice(id: number, _prev: FormState, _formData: FormData): Promise<FormState> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.from("notices").delete().eq("id", id).select("id");
  if (error || !data?.length) {
    return { error: dbErrorMessage(error, "공지를 삭제하지 못했어요. 권한이나 공지 상태를 확인해 주세요.") };
  }
  revalidatePath("/notices");
  redirect("/notices");
}
