import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DeleteNoticeButton } from "@/components/notices/DeleteNoticeButton";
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
        <DeleteNoticeButton action={deleteNotice.bind(null, id)} />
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
