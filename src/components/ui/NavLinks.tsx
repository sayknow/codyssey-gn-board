"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/notices", label: "공지" },
  { href: "/schedule", label: "일정" },
  { href: "/admin/users", label: "회원 관리", staffOnly: true },
];

export function NavLinks({ isStaff = false }: { isStaff?: boolean }) {
  const pathname = usePathname();
  const links = LINKS.filter((link) => !link.staffOnly || isStaff);

  return (
    <>
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap text-sm ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
