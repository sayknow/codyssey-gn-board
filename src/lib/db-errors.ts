// Supabase(PostgREST)가 돌려주는 에러를 사용자에게 보여 줄 한국어 문장으로 바꿉니다.
// DB 트리거·RPC가 던지는 메시지(raise exception '...')를 그대로 구분자로 씁니다.

type DbErrorLike = { code?: string; message?: string; details?: string } | null | undefined;

const RATE_LIMIT_MESSAGE = "너무 자주 요청했어요. 잠시 후 다시 시도해 주세요.";

export function dbErrorMessage(error: DbErrorLike, fallback: string) {
  if (!error) return fallback;
  const text = `${error.message ?? ""} ${error.details ?? ""}`;

  if (text.includes("rate_limited")) return RATE_LIMIT_MESSAGE;
  if (text.includes("invalid_parent_comment")) {
    return "답글을 달 수 없는 댓글이에요. 새로고침 후 다시 시도해 주세요.";
  }
  if (text.includes("staff_type_required")) return "운영진 소속(TP / PM / FT)을 선택해 주세요.";
  if (text.includes("cannot_change_own_role")) {
    return "본인 권한은 직접 바꿀 수 없어요. 다른 운영진에게 요청해 주세요.";
  }
  if (text.includes("user_not_found")) return "해당 회원을 찾지 못했어요. 새로고침해 주세요.";
  if (text.includes("display_name_len")) return "이름은 1~30자로 입력해 주세요.";
  if (
    text.includes("forbidden") ||
    text.includes("row-level security") ||
    error.code === "42501"
  ) {
    return "권한이 없어요. 운영진에게 문의해 주세요.";
  }
  return fallback;
}
