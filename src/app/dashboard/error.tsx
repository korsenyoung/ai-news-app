"use client";

import { useEffect } from "react";
import { focusRing } from "./ui";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 py-20 text-center"
    >
      <h1 className="text-base font-semibold">뉴스를 불러오지 못했어요</h1>
      <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        잠시 후 다시 시도해 주세요. 문제가 계속되면 새로고침해 보세요.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className={`mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 dark:bg-indigo-500 ${focusRing}`}
      >
        다시 시도
      </button>
    </div>
  );
}
