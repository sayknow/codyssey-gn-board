import { addComment, deleteComment } from "@/app/(main)/notices/[id]/actions";
import { formatDateTime } from "@/lib/date";
import { ActionButton } from "@/components/ui/ActionButton";
import type { Comment, Profile } from "@/types/app";
import { CommentForm } from "./CommentForm";

function CommentBody({
  comment,
  profile,
  hasReplies,
}: {
  comment: Comment;
  profile: Profile;
  hasReplies?: boolean;
}) {
  const fromStaff = comment.author?.role === "staff";
  const canDelete = comment.author_id === profile.id || profile.role === "staff";
  const handle = comment.author?.discord_username;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-semibold">{comment.author?.display_name ?? "알 수 없음"}</span>
        {/* 디스코드 핸들을 함께 보여 동명이인을 구분 (이름은 운영진만 고칠 수 있음) */}
        {handle && (
          <span className="text-xs text-muted">
            @{handle}
          </span>
        )}
        {fromStaff && (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">운영진</span>
        )}
        <time dateTime={comment.created_at} className="text-xs text-muted">
          {formatDateTime(comment.created_at)}
        </time>
        {canDelete && (
          <span className="ml-auto text-xs">
            <ActionButton
              action={deleteComment.bind(null, comment.id, comment.notice_id)}
              label="삭제"
              pendingText="삭제 중…"
              className="text-xs text-danger hover:underline"
              confirmMessage={hasReplies ? "댓글을 삭제할까요? 달린 답글도 함께 삭제돼요." : "댓글을 삭제할까요?"}
              errorClassName="max-w-44 text-right"
            />
          </span>
        )}
      </div>
      <p className="mt-1 leading-relaxed whitespace-pre-wrap">{comment.body}</p>
    </div>
  );
}

export function CommentThread({
  noticeId,
  comments,
  profile,
}: {
  noticeId: number;
  comments: Comment[];
  profile: Profile;
}) {
  const topLevel = comments.filter((c) => c.parent_id === null);
  const repliesOf = (id: number) => comments.filter((c) => c.parent_id === id);

  return (
    <section aria-labelledby="comments-heading" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 id="comments-heading" className="font-bold">
        질문·댓글 <span className="font-normal text-muted tabular-nums">{comments.length}</span>
      </h2>

      {topLevel.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          궁금한 점은 여기에 남겨 주세요. 이 공지 아래에만 모여서 나중에 다시 찾기 쉬워요.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {topLevel.map((c) => {
            const replies = repliesOf(c.id);
            return (
              <li key={c.id} className="py-4 first:pt-0">
                <CommentBody comment={c} profile={profile} hasReplies={replies.length > 0} />

                {replies.length > 0 && (
                  <ul className="mt-3 space-y-3 border-l-2 border-line pl-4">
                    {replies.map((r) => (
                      <li key={r.id}>
                        <CommentBody comment={r} profile={profile} />
                      </li>
                    ))}
                  </ul>
                )}

                {/* JS 없이 열고 닫히는 답글 입력창 */}
                <details className="group mt-2 pl-4">
                  <summary className="cursor-pointer list-none text-sm font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">답글 달기</span>
                    <span className="hidden group-open:inline">답글 닫기</span>
                  </summary>
                  <div className="mt-2">
                    <CommentForm
                      action={addComment.bind(null, noticeId, c.id)}
                      placeholder="답글을 입력해 주세요"
                      submitLabel="답글 남기기"
                      compact
                    />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-5 border-t border-line pt-5">
        <CommentForm
          action={addComment.bind(null, noticeId, null)}
          placeholder="질문이나 댓글을 남겨 주세요"
          submitLabel="댓글 남기기"
        />
      </div>
    </section>
  );
}
