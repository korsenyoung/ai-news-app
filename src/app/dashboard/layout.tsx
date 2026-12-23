import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { ImportButton } from "./import-button";
import { focusRing } from "./ui";

// 헤더를 레이아웃에 두면 error.tsx가 표시될 때도 헤더가 유지된다.
export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <div className="group/dashboard flex-1 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center">
            <Link
              href="/dashboard"
              className={`shrink-0 rounded font-script text-3xl font-bold leading-none [-webkit-text-stroke:0.6px_currentColor] ${focusRing}`}
            >
              AI NEWS
            </Link>
            {/* 가져오기 버튼(data-importing)이 진행 중일 때만 보인다. 좁은 화면에서는 간격을 줄이고 스피너만 표시한다. */}
            {/* 스크린 리더가 알림을 놓치지 않도록 status 영역은 항상 두고 내용만 토글한다. */}
            <div role="status" className="ml-2 sm:ml-[3cm]">
              <div className="hidden items-center gap-2 text-sm text-slate-500 group-has-[[data-importing]]/dashboard:flex dark:text-slate-400">
                <span
                  aria-hidden
                  className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600 dark:border-slate-700 dark:border-t-indigo-400"
                />
                <span className="sr-only sm:not-sr-only">
                  뉴스를 불러오는 중…
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ImportButton />
            <UserButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
