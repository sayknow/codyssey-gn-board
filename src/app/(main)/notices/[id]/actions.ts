"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/types/app";

function revalidateNotice(noticeId: number) {
  revalidatePath(`/notices/${noticeId}`);
  revalidatePath("/notices");
}

/** '확인했어요' 등록(next=true) / 취소(next=false). RLS가 본인 기록만 허용 */
export async function toggleAck(noticeId: number, next: boolean) {
  const profile = await requireMember();
  const supabase = await createClient();

  if (next) {
    const { error } = await supabase.from("notice_reads").insert({ notice_id: noticeId });
    // 23505 = 이미 확인함(중복 클릭) → 무시
    if (error && error.code !== "23505") throw new Error("확인 기록을 저장하지 못했어요.");
  } else {
    await supabase.from("notice_reads").delete().eq("notice_id", noticeId).eq("user_id", profile.id);
  }

  revalidateNotice(noticeId);
}

export async function addComment(
  noticeId: number,
  parentId: number | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireMember();
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: "내용을 입력해 주세요." };
  if (body.length > 2000) return { error: "댓글은 2000자 이내로 입력해 주세요." };

  const supabase = await createClient();

  // 답글은 같은 공지의 최상위 댓글에만 (1단계)
  if (parentId !== null) {
    const { data: parent } = await supabase
      .from("notice_comments")
      .select("id, parent_id")
      .eq("id", parentId)
      .eq("notice_id", noticeId)
      .maybeSingle();
    if (!parent || parent.parent_id !== null) return { error: "답글을 달 댓글을 찾지 못했어요." };
  }

  const { error } = await supabase
    .from("notice_comments")
    .insert({ notice_id: noticeId, parent_id: parentId, body });
  if (error) return { error: "댓글을 남기지 못했어요. 잠시 후 다시 시도해 주세요." };

  revalidateNotice(noticeId);
  return { ok: Date.now() };
}

/** 본인 댓글 또는 운영진만 삭제 가능 (RLS) */
export async function deleteComment(commentId: number, noticeId: number) {
  await requireMember();
  const supabase = await createClient();
  await supabase.from("notice_comments").delete().eq("id", commentId);
  revalidateNotice(noticeId);
}
