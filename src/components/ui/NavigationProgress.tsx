"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Phase = "idle" | "loading" | "done";
type State = { route: string; phase: Phase };

function ProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [state, setState] = useState<State>({ route: routeKey, phase: "idle" });

  // 이동이 끝나 URL이 실제로 바뀐 렌더에서 바로 "완료"로 넘긴다(효과 안에서 setState 하지 않음)
  if (state.route !== routeKey) {
    setState({ route: routeKey, phase: state.phase === "loading" ? "done" : state.phase });
  }

  const phase = state.phase;

  // 완료 표시는 잠깐만 보여 주고 숨긴다.
  useEffect(() => {
    if (phase !== "done") return;
    const timer = window.setTimeout(() => {
      setState((prev) => (prev.phase === "done" ? { ...prev, phase: "idle" } : prev));
    }, 240);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    let safety: number | undefined;

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download") || anchor.dataset.noProgress === "true") {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      // 외부 링크·같은 화면으로의 이동은 표시를 띄우지 않는다(띄우면 URL이 안 바뀌어 닫히지 않는다)
      const samePage = url.pathname === window.location.pathname && url.search === window.location.search;
      if (url.origin !== window.location.origin || samePage) return;

      setState((prev) => ({ ...prev, phase: "loading" }));
      window.clearTimeout(safety);
      // 이동이 실패해도 표시가 멈춰 있지 않게 하는 안전장치
      safety = window.setTimeout(() => {
        setState((prev) => (prev.phase === "loading" ? { ...prev, phase: "idle" } : prev));
      }, 10_000);
    };

    const onPopState = () => setState((prev) => (prev.phase === "loading" ? { ...prev, phase: "idle" } : prev));

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.clearTimeout(safety);
    };
  }, []);

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5">
        <div
          className="h-full bg-primary shadow-[0_0_6px_var(--color-primary)] transition-[width,opacity] ease-out"
          style={{
            width: phase === "idle" ? "0%" : phase === "done" ? "100%" : "72%",
            opacity: phase === "idle" ? 0 : 1,
            // 이동하는 동안에는 천천히 늘어나고(기다리는 느낌), 끝나면 빠르게 채운다
            transitionDuration: phase === "loading" ? "7000ms" : "200ms",
          }}
        />
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {phase === "loading" ? "페이지를 불러오는 중" : ""}
      </span>
    </>
  );
}

/**
 * 링크를 누르면 서버 응답을 기다리는 동안 상단에 얇은 진행 표시줄을 띄운다.
 * (응답 전에 화면이 멈춘 것처럼 보여 "뚝" 끊기는 느낌을 줄이는 용도. 화면 배치는 건드리지 않는다)
 */
export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <ProgressBar />
    </Suspense>
  );
}
