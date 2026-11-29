import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { NavLinks } from "@/components/ui/NavLinks";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireMember();

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <nav className="flex items-center gap-5">
            <Link href="/notices" className="font-bold tracking-tight">
              코디세이 경남
            </Link>
            <NavLinks isStaff={profile.role === "staff"} />
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="flex items-center gap-1.5">
              <span className="max-w-24 truncate sm:max-w-none">{profile.display_name}</span>
              {profile.role === "staff" && (
                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-primary">
                  운영진{profile.staff_type ? ` ${profile.staff_type}` : ""}
                </span>
              )}
            </span>
            <form action="/auth/signout" method="post">
              <button type="submit" className="whitespace-nowrap text-muted hover:text-ink">
                로그아웃
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-7">{children}</main>
    </>
  );
}
