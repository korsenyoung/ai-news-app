"use client";

import { useState, useTransition } from "react";
import { deleteArticleAction } from "./actions";
import { focusRing } from "./ui";

const buttonBase = `inline-flex min-h-10 items-center rounded px-2 text-sm disabled:opacity-60 ${focusRing}`;

/** 원문보기 옆의 뉴스저장·삭제 버튼 */
export function ArticleActions({ id }: { id: number }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      try {
        const r = await deleteArticleAction(id);
        if (!r.ok) setError(r.error);
        // 성공 시 Server Action의 refresh()로 목록에서 사라진다.
      } catch {
        setError("삭제하지 못했어요. 잠시 후 다시 시도해 주세요");
      }
    });
  }

  return (
    <>
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
      {/* TODO: 노션 저장 기능은 나중에 연결한다. 지금은 버튼만 있다. */}
      <button
        type="button"
        className={`${buttonBase} text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400`}
      >
        뉴스저장
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-busy={pending}
        className={`${buttonBase} text-slate-600 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400`}
      >
        {pending ? "삭제 중…" : "삭제"}
      </button>
    </>
  );
}
