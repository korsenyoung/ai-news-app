// 모든 화면 아래에 공통으로 보이는 푸터. mt-auto로 내용이 짧아도 화면 바닥에 붙는다.
export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <p className="mx-auto w-full max-w-6xl px-4 py-4 text-center text-xs text-slate-500 sm:px-6 dark:text-slate-400">
        Copyright 2026 AI 뉴스 수집기. Powered by Claude.
      </p>
    </footer>
  );
}
