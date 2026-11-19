import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";

// 이미 로그인된 사용자가 홈에 오면 대시보드로 보낸다.
async function RedirectIfSignedIn() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");
  return null;
}

export default function Home() {
  return (
    <>
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <Show when="signed-out">
        <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-6 text-center dark:bg-black">
          <h1 className="font-mono text-3xl font-bold tracking-tight text-black dark:text-zinc-50">
            AI NEWS
          </h1>
          <p className="max-w-md text-zinc-600 dark:text-zinc-400">
            해외 AI 뉴스를 한국어로 번역·요약해 드립니다. 시작하려면 로그인해
            주세요.
          </p>
          <div className="flex gap-3">
            <SignInButton mode="modal" forceRedirectUrl="/dashboard">
              <button className="h-11 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:opacity-85">
                로그인
              </button>
            </SignInButton>
            <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
              <button className="h-11 rounded-full border border-black/10 px-6 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10">
                회원가입
              </button>
            </SignUpButton>
          </div>
        </main>
      </Show>

      <Show when="signed-in">
        <header className="flex items-center justify-between border-b border-black/10 px-6 py-3 dark:border-white/15">
          <span className="font-mono font-bold">AI NEWS</span>
          <UserButton />
        </header>
        <main className="flex flex-1 items-center justify-center text-zinc-500">
          뉴스 목록이 여기에 표시됩니다.
        </main>
      </Show>
    </>
  );
}
