import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-7 text-center">
        <h1 className="text-xl font-bold">페이지를 찾지 못했어요</h1>
        <p className="mt-2 leading-relaxed text-muted">
          주소가 바뀌었거나, 볼 수 없는 공지일 수 있어요. 목록에서 다시 찾아 주세요.
        </p>
        <Link
          href="/notices"
          className="mt-6 inline-block rounded-md bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-strong"
        >
          공지 목록으로
        </Link>
      </div>
    </main>
  );
}
