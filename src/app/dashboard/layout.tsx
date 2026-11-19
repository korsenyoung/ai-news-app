import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { ImportButton } from "./import-button";
import { focusRing } from "./ui";

// 헤더를 레이아웃에 두면 error.tsx가 표시될 때도 헤더가 유지된다.
export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <div className="flex-1 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/dashboard"
            className={`rounded font-script text-3xl font-bold leading-none [-webkit-text-stroke:0.6px_currentColor] ${focusRing}`}
          >
            AI NEWS
          </Link>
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
