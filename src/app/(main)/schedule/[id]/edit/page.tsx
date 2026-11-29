import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { toKstParts } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { EventForm, type EventFormDefaults } from "@/components/schedule/EventForm";
import type { CalendarEvent } from "@/types/app";
import { deleteEvent, updateEvent } from "../../actions";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const supabase = await createClient();
  const [{ data }, { data: notices }] = await Promise.all([
    supabase
      .from("events")
      .select("id, title, description, kind, location, audience, starts_at, ends_at, all_day, visibility, notice_id")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("notices").select("id, title").order("created_at", { ascending: false }).limit(30),
  ]);
  if (!data) notFound();

  const event = data as CalendarEvent;
  const start = toKstParts(event.starts_at);
  const end = event.ends_at ? toKstParts(event.ends_at) : null;

  // 연결된 공지가 최근 30개 밖이면 목록에 추가
  const noticeOptions = notices ?? [];
  if (event.notice_id && !noticeOptions.some((n) => n.id === event.notice_id)) {
    const { data: linked } = await supabase.from("notices").select("id, title").eq("id", event.notice_id).maybeSingle();
    if (linked) noticeOptions.unshift(linked);
  }

  const defaults: EventFormDefaults = {
    title: event.title,
    description: event.description,
    kind: event.kind,
    location: event.location,
    audience: event.audience,
    all_day: event.all_day,
    start_date: start.date,
    start_time: event.all_day ? "10:00" : start.time,
    end_date: end && end.date !== start.date ? end.date : "",
    end_time: end && !event.all_day ? end.time : "",
    staff_only: event.visibility === "staff",
    notice_id: event.notice_id,
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">일정 수정</h1>
        <ActionButton
          action={deleteEvent.bind(null, id)}
          label="일정 삭제"
          pendingText="삭제 중…"
          className="text-sm font-medium text-danger hover:underline"
          confirmMessage="이 일정을 삭제할까요?"
          formClassName="text-right"
          errorClassName="max-w-56"
        />
      </div>
      <EventForm action={updateEvent.bind(null, id)} defaults={defaults} notices={noticeOptions} submitLabel="수정 저장" />
    </div>
  );
}
