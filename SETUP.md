# 코디세이 경남 공지 보드 — 설정 안내 (3일차 기준)

Next.js 16 + Supabase + Discord OAuth 기준입니다. 위에서부터 순서대로 진행하세요.

## 1. Next.js 프로젝트 만들기

```bash
npx create-next-app@latest codyssey-board --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
cd codyssey-board
npm i @supabase/supabase-js @supabase/ssr
```

생성된 `src` 폴더를 지우고, 이 압축 파일의 `src` 폴더로 통째로 교체하세요.
`.env.local.example`도 프로젝트 루트에 복사해 둡니다. `next.config.ts`는 생성된 그대로 두면 돼요.

> Next.js 15 프로젝트라면 `src/proxy.ts`를 `src/middleware.ts`로 이름을 바꾸고
> 안의 함수 이름도 `proxy` → `middleware`로 바꾸세요.

## 2. Supabase 프로젝트 & 스키마

1. supabase.com에서 새 프로젝트 생성 (Region: Northeast Asia (Seoul) 권장)
2. SQL Editor에서 `schema.sql` 전체 실행
   - 2일차 스키마를 이미 실행한 프로젝트라면 `migrations/day3.sql`만 실행하세요(여러 번 실행해도 안전해요).
3. 상단 **Connect** 버튼(또는 Project Settings → API)에서 URL과 Publishable key(또는 anon key) 복사
4. 프로젝트 루트에 `.env.local` 생성

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<복사한 키>
```

## 3. Discord 애플리케이션 만들기

1. https://discord.com/developers/applications → **New Application** (이름 예: 코디세이 경남 공지)
2. 왼쪽 **OAuth2** 메뉴
   - **Client ID** 복사
   - **Reset Secret** 눌러 **Client Secret** 복사 (다시 볼 수 없으니 바로 저장)
   - **Redirects**에 아래 주소 추가 후 저장
     `https://<project-ref>.supabase.co/auth/v1/callback`

## 4. Supabase에서 Discord 로그인 켜기

1. Authentication → **Sign In / Providers** → **Discord** 활성화
2. Client ID / Client Secret 붙여 넣고 저장
3. Authentication → **URL Configuration**
   - **Site URL**: 우선 `http://localhost:3000` (Vercel 배포 후 운영 주소로 변경)
   - **Redirect URLs**에 추가
     - `http://localhost:3000/**`
     - `https://<내-프로젝트>.vercel.app/**` (배포 후)
     - `https://*-<vercel-팀-slug>.vercel.app/**` (프리뷰 배포까지 쓰려면)

## 5. 로컬 실행 & 내 계정을 운영진으로 지정

```bash
npm run dev
```

1. http://localhost:3000 접속 → 디스코드로 로그인 → **승인 대기** 화면이 나오면 정상
2. 승인 대기 화면에서 실명으로 이름 저장
3. **첫 운영진만** Supabase SQL Editor에서 지정합니다. (그 뒤로는 앱의 `/admin/users` 화면에서 승인·역할 변경)

```sql
-- 가입자 확인 (최근 순) — 디스코드 정보도 함께 저장되어 있습니다
select p.id, p.display_name, p.discord_username, p.discord_id, p.role, u.email, p.created_at
from public.profiles p
join auth.users u on u.id = p.id
order by p.created_at desc;

-- 운영진 지정 (staff_type: TP / PM / FT)
update public.profiles set role = 'staff', staff_type = 'FT' where id = '<내 id>';

-- 교육생 승인 (여러 명, 대시보드에서 급할 때만)
update public.profiles set role = 'student' where id in ('<id1>', '<id2>');
```

4. 승인 대기 화면 새로고침 → 공지 보드로 이동 → 상단 **회원 관리**에서 나머지 회원을 승인

> **운영 메모**
> - 승인 후에는 본인이 이름을 바꿀 수 없습니다. 오타·동명이인은 `/admin/users`의 ‘이름 보정’으로 운영진이 고칩니다.
> - 디스코드 핸들·ID로 신청 명단과 대조한 뒤 승인하세요. 같은 사람의 부계정이 섞이는 사고를 줄여 줍니다.
> - 운영진은 본인 권한을 스스로 내릴 수 없게 막아 두었습니다(마지막 관리자가 사라지는 일 방지).

## 6. Vercel 배포

1. GitHub 저장소에 push (`.env.local`은 커밋하지 않음 — 기본 `.gitignore`에 포함됨)
2. vercel.com → **Add New Project** → 저장소 Import
3. **Environment Variables**에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 추가 → Deploy
4. 배포 주소가 나오면 Supabase **URL Configuration**의 Site URL을 그 주소로 바꾸고 Redirect URLs에 추가
5. 배포 주소에서 로그인 다시 확인

## 7. 동작 확인 체크리스트

- [ ] 로그아웃 상태로 `/notices` 접속 시 `/login`으로 이동
- [ ] 새 디스코드 계정 로그인 시 `/pending`, 이름 저장 가능
- [ ] 운영진: 공지 작성 / 수정 / 삭제 / 상단 고정·해제
- [ ] 카테고리 탭, 키워드 검색 (카테고리 선택 상태에서도 검색 유지)
- [ ] 두 번째 계정을 `student`로 승인 → ‘운영진 내부’ 탭과 ‘운영진만’ 공지가 안 보이고, 작성 버튼이 없음
- [ ] 교육생 계정으로 운영진 전용 공지 주소(`/notices/<id>`)를 직접 열면 404
- [ ] 운영진 계정에서 상단 **회원 관리** → 대기 회원 승인·보류 전환
- [ ] 교육생 계정에는 ‘회원 관리’가 보이지 않고 `/admin/users`로 들어가면 공지로 돌아감
- [ ] 공지가 21건 이상일 때 목록 하단 페이지 이동, ‘전체 N건’ 표시
- [ ] 브라우저 개발자 도구 → Network → 문서 응답 헤더에 `content-security-policy`, `x-frame-options` 확인
