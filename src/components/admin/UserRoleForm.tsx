"use client";

import { useActionState, useState } from "react";
import { setUserRole } from "@/app/(main)/admin/users/actions";
import type { StaffType, UserRole } from "@/types/app";

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "pending", label: "보류(승인 대기)" },
  { value: "student", label: "교육생" },
  { value: "staff", label: "운영진" },
];

const STAFF_TYPES: StaffType[] = ["TP", "PM", "FT"];

const select = "rounded-md border border-line bg-surface px-2 py-1.5 text-sm";

/** 회원 한 명의 역할·소속을 바꾸는 폼 */
export function UserRoleForm({
  userId,
  role,
  staffType,
}: {
  userId: string;
  role: UserRole;
  staffType: StaffType | null;
}) {
  const [state, formAction, pending] = useActionState(setUserRole.bind(null, userId), undefined);
  const [nextRole, setNextRole] = useState<UserRole>(role);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <select
        name="role"
        value={nextRole}
        onChange={(e) => setNextRole(e.target.value as UserRole)}
        aria-label="역할"
        className={select}
      >
        {ROLE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {nextRole === "staff" && (
        <select name="staff_type" defaultValue={staffType ?? ""} required aria-label="운영진 소속" className={select}>
          <option value="" disabled>
            소속 선택
          </option>
          {STAFF_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-60"
      >
        {pending ? "저장 중…" : "적용"}
      </button>

      {state?.error && (
        <p role="alert" className="w-full text-xs leading-snug text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="w-full text-xs text-cat-schedule">
          저장했어요.
        </p>
      )}
    </form>
  );
}
