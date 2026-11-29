import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { NoticeForm } from "@/components/notices/NoticeForm";
import type { Notice } from "@/types/app";
import { deleteNotice, updateNotice } from "../../actions";

export default async function EditNoticePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("notices")
    .select("id, title, body, category, visibility, is_pinned, requires_ack")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">공지 수정</h1>
        <ActionButton
          action={deleteNotice.bind(null, id)}
          label="공지 삭제"
          pendingText="삭제 중…"
          className="text-sm font-medium text-danger hover:underline"
          confirmMessage="이 공지를 삭제할까요? 댓글과 확인 기록도 함께 삭제돼요."
          formClassName="text-right"
          errorClassName="max-w-56"
        />
      </div>
      <NoticeForm
        action={updateNotice.bind(null, id)}
        defaults={data as Partial<Notice>}
        submitLabel="수정 저장"
        cancelHref={`/notices/${id}`}
      />
    </div>
  );
}
