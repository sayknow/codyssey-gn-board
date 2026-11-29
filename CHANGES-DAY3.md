# 3일차 변경 안내 — 보안·승인·페이지네이션

2일차 점검 보고서(`documents/codyssey-system/operations-and-security-review.md`)의 A·B 항목 중 앱 코드와 DB로 처리할 수 있는 것을 반영했습니다.

## 적용 방법

1. **DB (필수)** — 2일차 스키마를 이미 실행한 프로젝트라면 `migrations/day3.sql`을 Supabase SQL Editor에서 한 번 실행하세요.
   새 프로젝트라면 `schema.sql` 전체를 실행하면 됩니다(3일차 내용이 모두 들어 있어요).
2. **앱**

```bash
npm run lint && npm run build
git add . && git commit -m "3일차: 보안·회원 승인·공지 페이지네이션" && git push
```

3. 배포 후 본인 계정으로 `/admin/users`에 들어가 대기 중인 회원을 승인해 보세요.

## DB 변경 요약

| 변경 | 이유 |
|---|---|
| `profiles.discord_id`, `profiles.discord_username` 추가 | 가입자를 명단과 대조할 수 있게. 동명이인·부계정 승인 사고 방지 |
| `handle_new_user()`가 `raw_user_meta_data`의 `provider_id`/`sub`, `user_name`/`preferred_username`, `full_name`/`name`을 읽어 저장 | Discord OAuth 정보를 서버에서 한 번만 정확히 저장 |
| `check (char_length(btrim(display_name)) between 1 and 30)` | 빈 이름·거대 이름을 API로도 차단 |
| 본인 이름 수정은 `role = 'pending'`일 때만, 승인 후에는 운영진만 | 승인 뒤 실명 위장(대리 확인) 차단 |
| `notice_ack_events` 테이블 + `notice_reads` INSERT/DELETE 트리거 | 확인/취소 이력을 지우지 않고 append-only로 보존 |
| `notice_reads` INSERT는 `notice_id` 컬럼만 허용 | `user_id`·`read_at` 위조(소급 백데이트) 차단 |
| 확인 기록은 `requires_ack = true` 공지에만 | 정합성 (확인 요청 없는 공지에 기록 금지) |
| `check_comment_parent()` 트리거 + `check (btrim(body) <> '')` | 다른 공지 댓글·2단계 답글·공백 댓글 차단 |
| 댓글 조회 정책에 `is_member()` 명시 | `notices` 정책 변경 시 댓글이 따라 열리는 결합 제거 |
| 레이트 리밋 트리거 (댓글 1분 6건, 확인 10초 1건) | 도배·자원 고갈 방지 |
| RPC `set_user_role(uuid, user_role, staff_type)` | 운영진 화면에서 역할 변경. 정의자 함수 + `is_staff()` 검사로 자가 승격 차단 |
| RPC `list_users_for_staff()` | 회원 목록(디스코드 ID·가입일). `profiles`의 모든 컬럼을 일반 회원 API에 열지 않기 위해 정의자 RPC로 감쌈 |
| RPC `notice_read_status()`에 `discord_username` 추가 | 확인 명단에서 핸들 병기 |

> `notice_ack_events.notice_id`는 `notices.id`에 맞춰 `bigint`입니다(공지 id가 `bigint` identity).

## 추가된 파일

| 파일 | 역할 |
|---|---|
| `migrations/day3.sql` | 2일차 스키마 → 3일차 업그레이드 (기존 확인 기록을 이력 시작점으로 백필) |
| `src/app/(main)/admin/users/page.tsx` | 회원 승인·역할 관리 화면 (운영진 전용) |
| `src/app/(main)/admin/users/actions.ts` | 역할 변경·바로 승인·이름 보정 Server Action |
| `src/components/admin/UserRoleForm.tsx` | 역할·소속 선택 폼 (실패 메시지 표시) |
| `src/components/admin/UserNameForm.tsx` | 운영진의 이름 보정 폼 |
| `src/components/ui/ActionButton.tsx` | 확인창·제출 중 표시·실패 메시지를 가진 서버 액션 버튼 |
| `src/components/notices/NoticePagination.tsx` | 페이지당 20건, 이전/다음·현재 페이지/전체 건수 |
| `src/lib/db-errors.ts` | DB 트리거·RPC 오류를 한국어 안내 문구로 변환 |
| `src/app/error.tsx`, `src/app/not-found.tsx` | 흰 화면 대신 안내 (Supabase 일시정지 포함) |

## 수정된 파일

| 파일 | 변경 내용 |
|---|---|
| `schema.sql` | 위 DB 변경 전체 반영 |
| `next.config.ts` | 보안 헤더(CSP, `frame-ancestors 'none'`, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) |
| `src/app/(main)/notices/page.tsx` | `limit(50)` → `.range()` + `count: 'exact'`, `?page=` 페이지네이션, 검색 결과는 전체 건수 |
| `src/app/(main)/notices/actions.ts` | `togglePin`·`deleteNotice`가 실패를 반환 (0행 감지) |
| `src/app/(main)/notices/[id]/actions.ts` | `toggleAck`·`deleteComment` 실패 반환, 레이트 리밋 문구 변환 |
| `src/app/(main)/notices/[id]/page.tsx` | 확인 버튼에 표시용 시각 전달, 댓글 작성자에 `discord_username` |
| `src/app/(main)/schedule/actions.ts` | 존재하지 않는 날짜(2월 30일 등) 실값 검증, `deleteEvent` 실패 반환 |
| `src/lib/date.ts` | `isValidKstDateTime()`, `fromKstParts()`가 잘못된 날짜에 `null` |
| `src/types/app.ts` | `AdminUser`, `ReadStatusRow.discord_username`, 댓글 작성자 핸들 |
| `src/components/ui/NavLinks.tsx` | 운영진에게만 ‘회원 관리’ 링크 |
| `src/components/notices/AckSection.tsx` | 클라이언트 컴포넌트로 바꿔 실패 메시지 표시 |
| `src/components/notices/NoticeCard.tsx` | 고정/해제 실패 메시지 표시 |
| `src/components/notices/CommentThread.tsx` | 삭제 실패 메시지, 작성자 디스코드 핸들 표시 |
| `src/components/notices/ReadStatusPanel.tsx` | 확인/미확인 명단에 디스코드 핸들 병기 |
| `src/app/(main)/notices/[id]/edit/page.tsx`, `src/app/(main)/schedule/[id]/edit/page.tsx` | 삭제 버튼을 `ActionButton`으로 교체 |
| `src/app/(main)/layout.tsx` | 네비에 운영진 여부 전달 |
| `eslint.config.mjs` | `_`로 시작하는 미사용 인자 허용 (`useActionState`의 `(prev, formData)`) |
| `SETUP.md` | 승인 절차를 `/admin/users` 기준으로 갱신 |

## 삭제된 파일

| 파일 | 대체 |
|---|---|
| `src/components/ui/ConfirmDeleteForm.tsx` | `ActionButton` (실패 메시지 포함) |
| `src/components/ui/SubmitButton.tsx` | `ActionButton`·각 폼의 `useActionState` |
| `src/components/notices/DeleteNoticeButton.tsx` | `ActionButton` |

## 동작 방식 메모

- **승인 화면** `/admin/users`: 승인 대기·교육생·운영진 목록에 이름, 디스코드 핸들, 디스코드 ID, 가입일시가 보입니다. ‘교육생으로 바로 승인’ 버튼 또는 역할/소속 선택 후 ‘적용’으로 바뀝니다. **본인 권한은 내릴 수 없게** 막아 마지막 운영진이 사라지는 사고를 예방했습니다.
- **이름 통제**: 승인 전에는 `/pending`에서 본인이 실명을 저장할 수 있고, 승인 후에는 운영진만 ‘이름 보정’으로 고칩니다. 이름이 1~30자가 아니면 DB가 거부합니다.
- **확인 이력**: 확인·취소 때마다 `notice_ack_events`에 `ack`/`unack`이 쌓입니다. 현재 상태는 지금처럼 `notice_reads`이고, 이력은 운영진만 조회할 수 있습니다(앱 화면에는 아직 노출하지 않음).
- **레이트 리밋**: 같은 사람이 1분에 댓글 6건을 넘기거나 10초 안에 확인을 두 번 하면 DB가 막고, 화면에는 “너무 자주 요청했어요. 잠시 후 다시 시도해 주세요.”가 보입니다. 이미 확인한 공지에 다시 ‘확인했어요’를 누르는 중복 클릭은 조용히 무시합니다.
- **페이지네이션**: 페이지당 20건, `?page=`로 이동하며 검색어·카테고리가 유지됩니다. ‘전체 N건’은 실제 전체 건수입니다(예전에는 50건에서 잘린 값이었어요). 쪽수가 줄어 없는 페이지로 들어가면 첫 페이지 안내가 나옵니다.

## 검증 결과

- `npm run lint` 경고·오류 0
- `npm run build` 성공 (Next.js 16.4.6, 라우트 15개 + `/admin/users`)
- PostgreSQL 19(WASM, PGlite)에서 `schema.sql`을 그대로 실행해 RLS·GRANT·트리거 **46개 검사 통과**
  - 이름 위장 차단, 확인 기록 위조 차단, 확인 요청 없는 공지 기록 거부, 중복 클릭 무시, 10초 레이트 리밋, 댓글 1분 6건·2단계 답글·다른 공지 부모 거부, 역할 자가 승격·본인 강등 차단, `list_users_for_staff`/`notice_read_status` 권한 분리, 확인 이력 append/조회 권한 등
- 2일차 스키마에 `migrations/day3.sql`을 적용하는 경로도 별도 검증 **15개 통과** (Discord 정보 백필, 빈 이름 정리, 기존 확인 기록 이력 백필 포함)

> 실제 Supabase 프로젝트에는 붙여 보지 못했습니다. 배포 후 `/admin/users`에서 승인 1회, 댓글 1회, 확인 1회를 직접 눌러 보는 것을 권합니다.

## 동작 확인 체크리스트

- [ ] 운영진 계정 상단 네비에 ‘회원 관리’가 보이고, 교육생 계정에는 보이지 않음
- [ ] `/admin/users`에서 대기 회원이 디스코드 핸들·ID와 함께 보이고 ‘교육생으로 바로 승인’으로 바로 바뀜
- [ ] 승인된 교육생이 `/pending` 주소로 들어가도 공지로 튕기고, 이름을 바꿀 수 없음
- [ ] 운영진이 회원 이름을 ‘이름 보정’으로 고칠 수 있음
- [ ] 공지 목록에서 21건 이상일 때 이전/다음이 동작하고 ‘전체 N건’이 실제 건수와 같음
- [ ] 검색·카테고리를 켠 채 페이지를 넘겨도 필터가 유지됨
- [ ] 댓글을 1분에 7건 연속으로 남기면 “잠시 후 다시 시도” 안내가 보임
- [ ] 확인 → 취소 → 바로 다시 확인하면 레이트 리밋 안내가 보이고, 10초 뒤에는 정상 처리됨
- [ ] 응답 헤더에 `content-security-policy`, `x-frame-options: DENY`, `x-content-type-options: nosniff`가 있음

## 다음 단계 후보

확인 이력 화면(공지별 ack/unack 타임라인), 디스코드 웹훅 알림, 첨부 파일(Storage), 캘린더 월/주 뷰, 백업·계정 인수인계 문서(`OPERATIONS.md`)
