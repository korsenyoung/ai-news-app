"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addCategory } from "./actions";
import { focusRing } from "./ui";

export function AddCategory() {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  function cancel() {
    setEditing(false);
    setError(null);
  }

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    function onDown(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) cancel();
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [editing]);

  function submit() {
    const value = inputRef.current?.value ?? "";
    startTransition(async () => {
      const result = await addCategory(value);
      if (result.ok) cancel();
      else setError(result.error);
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`inline-flex h-10 shrink-0 items-center rounded-full border border-dashed border-slate-300 px-3.5 text-sm text-slate-500 transition-colors hover:border-indigo-500 hover:text-indigo-600 sm:h-9 dark:border-slate-700 dark:text-slate-400 ${focusRing}`}
      >
        + 카테고리 추가
      </button>
    );
  }

  return (
    <div ref={wrapRef} className="shrink-0">
      <input
        ref={inputRef}
        type="text"
        maxLength={30}
        disabled={pending}
        placeholder="카테고리 이름"
        aria-label="새 카테고리 이름"
        aria-invalid={error ? true : undefined}
        onChange={() => setError(null)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          } else if (e.key === "Escape") cancel();
        }}
        className={`h-10 w-40 rounded-full border border-slate-300 bg-white px-3.5 text-sm text-slate-900 disabled:opacity-60 sm:h-9 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${focusRing}`}
      />
      {error && (
        <p role="alert" className="mt-1 px-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
