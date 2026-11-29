"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { fromKstParts } from "@/lib/date";
import { dbErrorMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import type { EventKind, FormState, Visibility } from "@/types/app";

type EventInput = {
  title: string;
  description: string;
  kind: EventKind;
  location: string | null;
  audience: string | null;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  visibility: Visibility;
  notice_id: number | null;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const optional = (value: string) => (value ? value : null);

function parseEvent(formData: FormData): { data: EventInput } | { error: string } {
  const title = text(formData, "title");
  const kind = text(formData, "kind");
  const allDay = formData.get("all_day") === "on";
  const startDate = text(formData, "start_date");
  const startTime = text(formData, "start_time");
  const endDate = text(formData, "end_date");
  const endTime = text(formData, "end_time");
  const noticeId = text(formData, "notice_id");

  if (!title) return { error: "제목을 입력해 주세요." };
  if (title.length > 200) return { error: "제목은 200자 이내로 입력해 주세요." };
  if (kind !== "event" && kind !== "deadline") return { error: "일정 종류를 선택해 주세요." };
  if (!DATE_RE.test(startDate)) return { error: kind === "deadline" ? "마감 날짜를 입력해 주세요." : "시작 날짜를 입력해 주세요." };
  if (!allDay && !TIME_RE.test(startTime)) return { error: kind === "deadline" ? "마감 시각을 입력해 주세요." : "시작 시각을 입력해 주세요." };
  if (endDate && !DATE_RE.test(endDate)) return { error: "종료 날짜 형식이 올바르지 않아요." };
  if (endTime && !TIME_RE.test(endTime)) return { error: "종료 시각 형식이 올바르지 않아요." };

  // 입력값은 모두 KST로 해석. 달력에 없는 날짜(예: 2월 30일)는 여기서 거부
  const startsAt = fromKstParts(startDate, allDay ? "00:00" : startTime);
  if (!startsAt) return { error: "달력에 없는 날짜예요. 날짜와 시각을 다시 확인해 주세요." };

  let endsAt: string | null = null;
  if (kind === "event") {
    if (allDay && endDate && endDate !== startDate) {
      endsAt = fromKstParts(endDate, "23:59");
      if (!endsAt) return { error: "종료 날짜를 확인해 주세요." };
    } else if (!allDay && endTime) {
      endsAt = fromKstParts(endDate || startDate, endTime);
      if (!endsAt) return { error: "종료 시각을 확인해 주세요." };
    }
  }
  if (endsAt && endsAt < startsAt) return { error: "종료가 시작보다 빠를 수 없어요." };

  return {
    data: {
      title,
      description: text(formData, "description"),
      kind,
      location: optional(text(formData, "location")),
      audience: optional(text(formData, "audience")),
      starts_at: startsAt,
      ends_at: endsAt,
      all_day: allDay,
      visibility: formData.get("staff_only") === "on" ? "staff" : "public",
      notice_id: noticeId && /^\d+$/.test(noticeId) ? Number(noticeId) : null,
    },
  };
}

function revalidateSchedule(noticeId?: number | null) {
  revalidatePath("/schedule");
  if (noticeId) revalidatePath(`/notices/${noticeId}`);
}

export async function createEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  const parsed = parseEvent(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { error } = await supabase.from("events").insert(parsed.data);
  if (error) return { error: "일정을 등록하지 못했어요. 잠시 후 다시 시도해 주세요." };

  revalidateSchedule(parsed.data.notice_id);
  redirect("/schedule");
}

export async function updateEvent(id: number, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  const parsed = parseEvent(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { data, error } = await supabase.from("events").update(parsed.data).eq("id", id).select("id");
  if (error || !data?.length) return { error: "일정을 수정하지 못했어요. 권한이나 일정 상태를 확인해 주세요." };

  revalidateSchedule(parsed.data.notice_id);
  redirect("/schedule");
}

export async function deleteEvent(id: number, _prev: FormState, _formData: FormData): Promise<FormState> {
  await requireStaff();
  const supabase = await createClient();
  // RLS에 막히면 에러 없이 0행이므로 select로 실제 삭제 여부를 확인
  const { data, error } = await supabase.from("events").delete().eq("id", id).select("id");
  if (error || !data?.length) {
    return { error: dbErrorMessage(error, "일정을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.") };
  }
  revalidateSchedule();
  redirect("/schedule");
}
