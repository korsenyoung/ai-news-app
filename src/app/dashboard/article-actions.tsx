"use client";

import { useState, useTransition } from "react";
import {
  deleteArticleAction,
  saveArticleToNotionAction,
  unsaveArticleAction,
} from "./actions";
import { focusRing } from "./ui";

const buttonBase = `inline-flex min-h-10 items-center rounded px-2 text-sm disabled:opacity-60 ${focusRing}`;

/** 원문보기 옆의 뉴스저장 버튼 */
export function ArticleActions({
  id,
  saved,
}: {
  id: number;
  saved: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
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
    </>
  );
}

/** 구름 모양 풍선. 부모에 group 클래스가 있어야 hover·포커스 때 보인다. */
function CloudTooltip({ children }: { children: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full right-0 z-10 mb-3 hidden h-16 w-40 items-center justify-center text-xs font-medium text-red-700 group-focus-within:flex group-hover:flex dark:text-red-400"
    >
      {/* 구름 모양 풍선 */}
      <svg
        aria-hidden="true"
        viewBox="0 0 140 56"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible fill-white stroke-red-200 drop-shadow-md dark:fill-slate-900 dark:stroke-red-500/40"
      >
        <path
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          d="M30 50 C12 50 6 34 20 28 C14 14 34 6 46 15 C52 1 78 1 84 15 C96 6 118 10 114 26 C132 26 136 50 114 50 Z"
        />
      </svg>
      <span className="relative whitespace-nowrap pb-1">{children}</span>
      {/* 구름 꼬리(작은 방울) */}
      <span className="absolute -bottom-2 right-4 size-2.5 rounded-full border border-red-200 bg-white dark:border-red-500/40 dark:bg-slate-900" />
      <span className="absolute -bottom-3.5 right-3 size-1.5 rounded-full border border-red-200 bg-white dark:border-red-500/40 dark:bg-slate-900" />
    </span>
  );
}

/** 카드 오른쪽 상단의 X(삭제) 버튼. 부모 카드가 relative여야 한다. */
export function DeleteArticleButton({ id }: { id: number }) {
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
    <div className="absolute right-3 top-4 z-10 flex flex-col items-end">
      <span className="group relative inline-flex">
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          aria-busy={pending}
          aria-label="뉴스 삭제"
          className={`inline-flex size-8 items-center justify-center rounded-md border border-red-200 bg-red-100 text-xl font-bold leading-none text-slate-500 hover:bg-red-200 hover:text-slate-700 disabled:opacity-60 dark:border-red-500/30 dark:bg-red-950/60 dark:text-slate-400 dark:hover:bg-red-900/60 dark:hover:text-slate-200 ${focusRing}`}
        >
          {pending ? <span className="text-xs">…</span> : "×"}
        </button>
        <CloudTooltip>뉴스를 삭제합니다.</CloudTooltip>
      </span>
      {error && (
        <span role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
