"use client";

import { useState, useTransition } from "react";
import {
  deleteArticleAction,
  saveArticleToNotionAction,
  unsaveArticleAction,
} from "./actions";
import { focusRing } from "./ui";

const buttonBase = `inline-flex min-h-10 items-center rounded px-2 text-sm disabled:opacity-60 ${focusRing}`;

/** 원문보기 옆의 뉴스저장·삭제 버튼 */
export function ArticleActions({
  id,
  saved,
}: {
  id: number;
  saved: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [saving, startSaving] = useTransition();
  const [unsaving, startUnsaving] = useTransition();

  function unsave() {
    setError(null);
    startUnsaving(async () => {
      try {
        const r = await unsaveArticleAction(id);
        if (!r.ok) setError(r.error);
        // 성공 시 Server Action의 refresh()로 '뉴스저장' 버튼으로 돌아간다.
      } catch {
        setError("삭제하지 못했어요. 잠시 후 다시 시도해 주세요");
      }
    });
  }

  function save() {
    setError(null);
    startSaving(async () => {
      try {
        const r = await saveArticleToNotionAction(id);
        if (!r.ok) setError(r.error);
        // 성공 시 Server Action의 refresh()로 '저장됨' 버튼으로 바뀐다.
      } catch {
        setError("저장하지 못했어요. 잠시 후 다시 시도해 주세요");
      }
    });
  }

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
      {saved ? (
        <span className="group relative inline-flex">
          <button
            type="button"
            onClick={unsave}
            disabled={unsaving}
            aria-busy={unsaving}
            aria-label="저장됨. 누르면 노션에 저장된 데이터를 삭제합니다."
            className={`${buttonBase} font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 ${unsaving ? "" : "disabled:opacity-100"}`}
          >
            {unsaving ? "삭제 중…" : "저장됨"}
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute bottom-full right-0 z-10 mb-1 hidden whitespace-nowrap rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 shadow-md group-focus-within:block group-hover:block dark:border-red-500/40 dark:bg-slate-900 dark:text-red-400"
          >
            저장된 데이터를 삭제합니다.
          </span>
        </span>
      ) : (
        <button
          type="button"
          onClick={save}
          disabled={saving}
          aria-busy={saving}
          className={`${buttonBase} text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400`}
        >
          {saving ? "저장 중…" : "뉴스저장"}
        </button>
      )}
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
