"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteCategoryAction, renameCategoryAction } from "./actions";
import { focusRing } from "./ui";

type Mode = "closed" | "menu" | "rename" | "confirm";

export function CategoryMenu({
  id,
  name,
  active,
}: {
  id: number;
  name: string;
  active: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("closed");
  const [error, setError] = useState<string | null>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [pending, startTransition] = useTransition();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function close() {
    setMode("closed");
    setError(null);
  }

  useEffect(() => {
    if (mode === "closed") return;
    if (mode === "rename") inputRef.current?.select();
    function onDown(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("resize", close);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mode]);

  function rename() {
    const value = inputRef.current?.value ?? "";
    startTransition(async () => {
      const result = await renameCategoryAction(id, value);
      if (result.ok) close();
      else setError(result.error);
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteCategoryAction(id);
      if (!result.ok) return setError(result.error);
      close();
      if (active) router.replace("/dashboard");
    });
  }

  const item =
    "block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800";

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={`${name} 카테고리 메뉴`}
        aria-haspopup="menu"
        aria-expanded={mode !== "closed"}
        onClick={(e) => {
          // 칩 바가 overflow-x-auto라 absolute 패널이 잘리므로 fixed 좌표를 쓴다.
          const r = e.currentTarget.getBoundingClientRect();
          const left = Math.max(8, Math.min(r.left, window.innerWidth - 232));
          setPos({ top: r.bottom + 4, left });
          setMode(mode === "closed" ? "menu" : "closed");
        }}
        className={`inline-flex size-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 sm:size-9 dark:text-slate-400 dark:hover:bg-slate-800 ${focusRing}`}
      >
        <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>

      {mode !== "closed" && (
        <div
          role={mode === "menu" ? "menu" : "dialog"}
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-20 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900"
        >
          {mode === "menu" && (
            <>
              <button type="button" role="menuitem" className={item} onClick={() => setMode("rename")}>
                이름 수정
              </button>
              <button
                type="button"
                role="menuitem"
                className={`${item} text-red-600 dark:text-red-400`}
                onClick={() => setMode("confirm")}
              >
                삭제
              </button>
            </>
          )}

          {mode === "rename" && (
            <div className="p-3">
              <input
                ref={inputRef}
                autoFocus
                type="text"
                maxLength={30}
                defaultValue={name}
                disabled={pending}
                aria-label="카테고리 이름"
                onChange={() => setError(null)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    rename();
                  }
                }}
                className={`h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 ${focusRing}`}
              />
              {error && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
            </div>
          )}

          {mode === "confirm" && (
            <div className="p-3">
              <p className="text-sm text-slate-700 dark:text-slate-200">
                삭제하면 이 카테고리의 뉴스는 &apos;기타&apos;로 이동해요.
              </p>
              {error && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={close}
                  className={`rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 ${focusRing}`}
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={remove}
                  className={`rounded-md bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-60 ${focusRing}`}
                >
                  {pending ? "삭제 중…" : "삭제"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
