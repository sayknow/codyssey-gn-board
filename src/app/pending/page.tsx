import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { NameForm } from "./NameForm";

export default async function PendingPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (profile && profile.role !== "pending") redirect("/notices");

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-7">
        <h1 className="text-xl font-bold">승인을 기다리고 있어요</h1>
        {profile ? (
          <>
            <p className="mt-2 leading-relaxed text-muted">
              운영진이 계정을 승인하면 공지 보드를 볼 수 있어요. 확인 현황에 이 이름이 표시되니 실명으로 바꿔 주세요.
              승인 후에는 이 페이지를 새로고침하면 바로 이동해요.
            </p>
            <NameForm defaultName={profile.display_name} />
          </>
        ) : (
          <p className="mt-2 leading-relaxed text-muted">
            계정 정보가 아직 만들어지지 않았어요. 운영진에게 디스코드 닉네임과 함께 알려 주세요.
          </p>
        )}
        <form action="/auth/signout" method="post" className="mt-6 border-t border-line pt-4">
          <button type="submit" className="text-sm text-muted underline-offset-4 hover:underline">
            다른 계정으로 로그인
          </button>
        </form>
      </div>
    </main>
  );
}
