export type UserRole = "pending" | "student" | "staff";
export type StaffType = "TP" | "PM" | "FT";
export type NoticeCategory = "schedule" | "assignment" | "admin" | "staff_internal";
export type Visibility = "public" | "staff";
export type EventKind = "event" | "deadline";

export type Profile = {
  id: string;
  display_name: string;
  role: UserRole;
  staff_type: StaffType | null;
};

/** /admin/users 목록용 — list_users_for_staff() RPC가 운영진에게만 돌려줌 */
export type AdminUser = {
  id: string;
  display_name: string;
  role: UserRole;
  staff_type: StaffType | null;
  discord_id: string | null;
  discord_username: string | null;
  created_at: string;
};

export type Notice = {
  id: number;
  title: string;
  body: string;
  category: NoticeCategory;
  visibility: Visibility;
  is_pinned: boolean;
  requires_ack: boolean;
  created_at: string;
  updated_at: string;
  author: { display_name: string } | null;
};

/** 목록용: 댓글 수와 확인 기록이 함께 조회됨 */
export type NoticeWithStats = Notice & {
  comments: { count: number }[];
  reads: { user_id: string }[]; // 교육생은 RLS로 본인 기록만, 운영진은 전체
};

/** 카드에 표시할 확인 상태 */
export type AckSummary =
  | { kind: "staff"; count: number; total: number }
  | { kind: "student"; done: boolean };

export type Comment = {
  id: number;
  notice_id: number;
  parent_id: number | null;
  author_id: string;
  body: string;
  created_at: string;
  author: { display_name: string; role: UserRole; discord_username: string | null } | null;
};

export type ReadStatusRow = {
  user_id: string;
  display_name: string;
  discord_username: string | null;
  read_at: string | null;
};

export type CalendarEvent = {
  id: number;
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
  notice: { id: number; title: string } | null;
};

/** ok에는 성공 시각을 넣어, 같은 결과가 연달아 와도 변화를 감지할 수 있게 함 */
export type FormState = { error?: string; ok?: number } | undefined;
