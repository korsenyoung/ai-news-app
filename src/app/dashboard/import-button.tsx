"use client";

import { useEffect, useState, useTransition } from "react";
import { importNews, type ImportResult } from "./actions";
import { focusRing } from "./ui";

function message(r: ImportResult) {
  if (!r.ok) return r.error;
  const base =
    r.added > 0 ? `${r.added}건을 새로 가져왔어요` : "새로운 뉴스가 없어요";
  const withSources =
    r.failedSources.length > 0
      ? `${base} (${r.failedSources.join(", ")}은(는) 가져오지 못했어요)`
      : base;
  return r.aiNote ? `${withSources}. ${r.aiNote}` : withSources;
}

export function ImportButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ImportResult | null>(null);

  // 결과 배너는 잠시 후 자동으로 사라진다.
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => setResult(null), 6000);
    return () => clearTimeout(t);
  }, [result]);

  function run() {
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await importNews());
      } catch {
        setResult({
          ok: false,
          error: "뉴스를 가져오지 못했어요. 잠시 후 다시 시도해 주세요",
        });
      }
    });
  }

  const failed = result && (!result.ok || result.failedSources.length > 0 || !!result.aiNote);

  return (
    <>
      <button
        type="button"
        onClick={run}
        disabled={pending}
        aria-busy={pending}
        data-importing={pending || undefined}
        className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-pink-200 px-4 text-sm font-medium text-pink-900 shadow-sm hover:bg-pink-300 disabled:opacity-60 dark:bg-pink-900/50 dark:text-pink-100 dark:hover:bg-pink-900/70 ${focusRing}`}
      >
        {pending && (
          <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
        {pending ? "가져오는 중…" : "뉴스 가져오기"}
      </button>

      {result && (
        <div
          role={result.ok ? "status" : "alert"}
          className={`fixed inset-x-4 top-16 z-20 mx-auto max-w-md rounded-lg border px-4 py-3 text-sm shadow-lg ${
            failed
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
          }`}
        >
          {message(result)}
        </div>
      )}
    </>
  );
}
