"use client";

export function DeleteNoticeButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("이 공지를 삭제할까요? 댓글과 확인 기록도 함께 삭제돼요.")) e.preventDefault();
      }}
    >
      <button type="submit" className="text-sm font-medium text-danger hover:underline">
        공지 삭제
      </button>
    </form>
  );
}
