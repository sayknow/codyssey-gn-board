import { requireStaff } from "@/lib/auth";
import { kstDateKey } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import { EventForm } from "@/components/schedule/EventForm";
import { createEvent } from "../actions";

export default async function NewEventPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requireStaff();
  const noticeParam = Number((await searchParams).notice);

  const supabase = await createClient();
  const { data: notices } = await supabase
    .from("notices")
    .select("id, title")
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">일정 등록</h1>
      <EventForm
        action={createEvent}
        notices={notices ?? []}
        submitLabel="일정 등록"
        defaults={{
          start_date: kstDateKey(new Date()),
          start_time: "10:00",
          notice_id: Number.isInteger(noticeParam) && noticeParam > 0 ? noticeParam : null,
        }}
      />
    </div>
  );
}
