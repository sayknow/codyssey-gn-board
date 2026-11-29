import { requireStaff } from "@/lib/auth";
import { NoticeForm } from "@/components/notices/NoticeForm";
import { createNotice } from "../actions";

export default async function NewNoticePage() {
  await requireStaff();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">공지 작성</h1>
      <NoticeForm action={createNotice} submitLabel="공지 게시" cancelHref="/notices" />
    </div>
  );
}
