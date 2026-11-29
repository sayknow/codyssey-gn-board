# 2일차 변경 안내

DB 변경은 없어요. 1일차에 실행한 `schema.sql`(테이블, RLS, `notice_read_status` 함수)을 그대로 씁니다.

## 적용 방법

가장 간단한 방법은 프로젝트의 `src` 폴더를 이 압축 파일의 `src`로 통째로 교체하는 거예요.
1일차 이후 직접 고친 파일이 있다면 아래 목록에서 **수정** 표시된 파일만 비교해서 합치세요.

```bash
npm run lint && npm run build   # 로컬 확인
git add . && git commit -m "2일차: 댓글, 확인 체크, 일정 보드" && git push   # Vercel 자동 재배포
```

## 추가된 파일

| 파일 | 역할 |
|---|---|
| `src/app/(main)/notices/[id]/actions.ts` | 확인 등록·취소, 댓글·답글 작성, 댓글 삭제 |
| `src/components/notices/AckSection.tsx` | 교육생용 ‘확인했어요’ 버튼과 확인 완료 표시 |
| `src/components/notices/ReadStatusPanel.tsx` | 운영진용 확인/미확인 현황 (진행 막대, 명단) |
| `src/components/notices/CopyNamesButton.tsx` | 미확인자 이름 복사 (디스코드 안내용) |
| `src/components/notices/CommentThread.tsx` | 댓글 목록, 1단계 답글, 삭제 |
| `src/components/notices/CommentForm.tsx` | 댓글·답글 입력 (실패 시 입력 내용 유지) |
| `src/app/(main)/schedule/page.tsx` | 일정 보드: 다가오는 일정 / 마감만 / 지난 일정 |
| `src/app/(main)/schedule/actions.ts` | 일정 등록·수정·삭제 (입력값을 KST로 해석) |
| `src/app/(main)/schedule/new/page.tsx` | 일정 등록 (`?notice=<id>`로 관련 공지 미리 선택) |
| `src/app/(main)/schedule/[id]/edit/page.tsx` | 일정 수정·삭제 |
| `src/components/schedule/EventForm.tsx` | 일정/마감 종류에 따라 입력칸이 바뀌는 폼 |
| `src/components/schedule/EventItem.tsx` | 일정 카드 (시간, 장소, 대상, 관련 공지) |
| `src/components/schedule/DdayBadge.tsx` | 마감 D-day 배지 |
| `src/components/ui/SubmitButton.tsx` | 제출 중 상태 표시 버튼 |
| `src/components/ui/ConfirmDeleteForm.tsx` | 확인창을 띄우는 삭제 버튼 |
| `src/components/ui/NavLinks.tsx` | 현재 메뉴가 강조되는 상단 네비 |

## 수정된 파일

| 파일 | 변경 내용 |
|---|---|
| `src/types/app.ts` | 댓글·일정·확인 현황 타입 추가, `FormState`에 `ok` 추가 |
| `src/lib/date.ts` | KST 날짜 키, D-day, 폼 입력값 ↔ ISO 변환 함수 추가 |
| `src/app/(main)/layout.tsx` | 네비에 ‘일정’ 메뉴 추가 |
| `src/app/(main)/notices/page.tsx` | 목록에 댓글 수, 확인 상태 함께 조회 |
| `src/components/notices/NoticeCard.tsx` | 댓글 수, 확인 배지 (운영진 `확인 n/전체`, 교육생 `확인함`/`확인 필요`) |
| `src/app/(main)/notices/[id]/page.tsx` | 확인 버튼, 확인 현황, 관련 일정, 댓글 스레드, ‘관련 일정 등록’ 링크 |

## 동작 방식 메모

- **확인 체크**는 공지 작성 시 ‘확인 요청’을 켠 공지에만 나타나요. 교육생에게는 버튼이, 운영진에게는 현황 패널이 보여요. 현황은 승인된 교육생(`role = 'student'`)만 대상으로 세요.
- **답글**은 최상위 댓글에만 달 수 있어요(1단계). 댓글을 지우면 달린 답글도 함께 지워지고, 운영진은 모든 댓글을 지울 수 있어요.
- **다가오는 일정**은 오늘 0시(KST) 이후 일정과, 이미 시작했지만 아직 끝나지 않은 여러 날 일정을 보여 줘요. 진행 중인 일정은 ‘오늘’ 묶음에 들어가요.
- **마감**은 종료 시각 없이 마감 시점 하나만 저장하고, 날짜 기준으로 D-day를 계산해요. 오늘·내일은 빨강, 3일 이내는 노랑 배지예요.

## 동작 확인 체크리스트

- [ ] 교육생 계정: ‘확인 요청’ 공지에서 ‘확인했어요’ → 목록 배지가 ‘확인함’으로 바뀜, 취소도 가능
- [ ] 운영진 계정: 같은 공지에서 확인 현황 숫자와 명단이 바뀜, ‘이름 복사’로 미확인자 복사
- [ ] 댓글 작성 → 공지 목록에 ‘댓글 1’ 표시, 운영진 댓글에 ‘운영진’ 배지
- [ ] 다른 사람 댓글에는 교육생에게 삭제 버튼이 안 보임
- [ ] 일정 등록 (일정 / 마감 / 종일 / 여러 날) → 날짜별로 묶여 표시, 마감에 D-day
- [ ] 밤 9시 이후(UTC 기준 날짜가 바뀌는 시간)에도 ‘오늘’ 묶음과 D-day가 한국 날짜 기준으로 맞음
- [ ] ‘운영진만 보기’ 일정이 교육생 일정 보드에 안 보임
- [ ] 공지 상세의 ‘관련 일정 등록’ → 폼에 공지가 미리 선택됨 → 저장 후 공지 상세에 관련 일정 표시

## 다음 단계 후보

주간/월간 캘린더 보기, 회원 승인·역할 관리 화면, 공지 목록 페이지네이션, 새 공지를 디스코드 채널로 알리는 웹훅
