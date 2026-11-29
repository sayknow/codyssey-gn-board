import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DiscordLoginButton } from "@/components/auth/DiscordLoginButton";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { profile } = await getSession();
  if (profile?.role === "student" || profile?.role === "staff") redirect("/notices");
  if (profile?.role === "pending") redirect("/pending");

  const { error } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-7">
        <h1 className="text-2xl font-bold tracking-tight">코디세이 경남 공지</h1>
        <p className="mt-2 leading-relaxed text-muted">
          공지와 일정을 한곳에서 확인해요. 처음 로그인하면 운영진 승인 후 이용할 수 있어요.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
            로그인이 완료되지 않았어요. 다시 시도해 주세요.
          </p>
        )}
        <div className="mt-6">
          <DiscordLoginButton />
        </div>
      </div>
    </main>
  );
}
