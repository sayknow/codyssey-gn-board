import type { Metadata } from "next";
import { Suspense } from "react";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import "./globals.css";

export const metadata: Metadata = {
  title: "코디세이 경남 공지",
  description: "코디세이 경남캠퍼스 공지·일정 보드",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-dvh">
        <NavigationProgress />
        {/* 모든 화면이 로그인 사용자별로 달라서(쿠키 사용) 전체를 동적 영역으로 둡니다 */}
        <Suspense fallback={null}>{children}</Suspense>
      </body>
    </html>
  );
}
