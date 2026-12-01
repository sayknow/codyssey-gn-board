import { requireStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/ui/ActionButton";
import { UserNameForm } from "@/components/admin/UserNameForm";
import { UserRoleForm } from "@/components/admin/UserRoleForm";
import type { AdminUser } from "@/types/app";
import { approveAsStudent } from "./actions";

function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  return (
    <li className="space-y-2.5 rounded-lg border border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-semibold">{user.display_name}</span>
        {isSelf && <span className="text-xs text-muted">(나)</span>}
        {user.role === "staff" && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
            운영진{user.staff_type ? ` ${user.staff_type}` : ""}
          </span>
        )}
        {user.discord_username && <span className="text-sm text-muted">@{user.discord_username}</span>}
      </div>

      <dl className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted">
        <div className="flex gap-1">
          <dt>Discord ID</dt>
          <dd className="font-mono break-all">{user.discord_id ?? "없음"}</dd>
        </div>
        <div className="flex gap-1">
          <dt>가입</dt>
          <dd className="tabular-nums">{formatDateTime(user.created_at)}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-start gap-2">
        <UserRoleForm userId={user.id} role={user.role} staffType={user.staff_type} />
        {user.role === "pending" && (
          <ActionButton
            action={approveAsStudent.bind(null, user.id)}
            label="교육생으로 바로 승인"
            pendingText="승인 중…"
            className="rounded-md bg-cat-schedule px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90"
          />
        )}
      </div>

      <UserNameForm userId={user.id} displayName={user.display_name} />
    </li>
  );
}

function UserSection({
  title,
  description,
  users,
  meId,
  emptyText,
}: {
  title: string;
  description?: string;
  users: AdminUser[];
  meId: string;
  emptyText: string;
}) {
  return (
    <section aria-label={title} className="space-y-2">
      <div>
        <h2 className="font-bold">
          {title} <span className="font-normal text-muted tabular-nums">{users.length}명</span>
        </h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {users.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="space-y-2">
          {users.map((user) => (
            <UserRow key={user.id} user={user} isSelf={user.id === meId} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function AdminUsersPage() {
  const supabase = await createClient();
  // 내 프로필(권한 검사)과 회원 목록 RPC를 동시에 출발
  const [me, usersRes] = await Promise.all([requireStaff(), supabase.rpc("list_users_for_staff")]);
  const { data, error } = usersRes;
  const users = (data ?? []) as AdminUser[];

  const pending = users.filter((u) => u.role === "pending");
  const students = users.filter((u) => u.role === "student");
  const staff = users.filter((u) => u.role === "staff");

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">회원 관리</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          디스코드 핸들과 ID를 명단과 대조해 승인해 주세요. 승인 후에는 본인이 이름을 바꿀 수 없고, 운영진만 보정할 수
          있어요.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          회원 목록을 불러오지 못했어요. 새로고침해 주세요.
        </p>
      )}

      {!error && (
        <>
          <p className="rounded-lg bg-surface px-4 py-3 text-sm tabular-nums ring-1 ring-line">
            승인 대기 <strong className="text-primary">{pending.length}</strong> · 교육생{" "}
            <strong>{students.length}</strong> · 운영진 <strong>{staff.length}</strong>
          </p>

          <UserSection
            title="승인 대기"
            description="가입 직후 상태예요. 확인 후 교육생 또는 운영진으로 바꿔 주세요."
            users={pending}
            meId={me.id}
            emptyText="대기 중인 회원이 없어요."
          />
          <UserSection
            title="교육생"
            users={students}
            meId={me.id}
            emptyText="아직 승인된 교육생이 없어요."
          />
          <UserSection
            title="운영진"
            users={staff}
            meId={me.id}
            emptyText="운영진이 없어요."
          />
        </>
      )}
    </div>
  );
}
