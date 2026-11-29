"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useRef } from "react";
import { categoryColor, focusRing } from "./ui";

function Spinner() {
  return (
    <svg
      className="size-3.5 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
        opacity="0.3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

// 개수 자리에 스피너를 대신 넣어 레이아웃이 흔들리지 않게 한다.
function Count({ count }: { count: number }) {
  const { pending } = useLinkStatus();
  return (
    <span className="ml-1.5 inline-flex min-w-3.5 items-center justify-center text-xs opacity-70">
      {pending ? <Spinner /> : count}
    </span>
  );
}

export function CategoryChip({
  href,
  active,
  label,
  count,
  color,
}: {
  href: string;
  active: boolean;
  label: string;
  count: number;
  /** 카테고리 이름 (없으면 '전체' 칩) */
  color?: string;
}) {
  const palette = color ? categoryColor(color) : undefined;
  const ref = useRef<HTMLAnchorElement>(null);

  // 가로 스크롤 중 선택된 칩이 화면 밖에 있으면 보이는 위치로 맞춘다.
  useEffect(() => {
    if (active) {
      ref.current?.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }, [active]);

  return (
    <Link
      ref={ref}
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors sm:h-9 sm:px-3.5 ${focusRing} ${
        active
          ? `font-bold ${palette?.active ?? "border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-900/50 dark:text-sky-200"}`
          : `font-semibold ${palette?.chip ?? "border-slate-200 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"}`
      }`}
    >
      {palette && (
        <span
          aria-hidden
          className={`mr-1.5 size-2 shrink-0 rounded-full ${palette.dot}`}
        />
      )}
      {label}
      <Count count={count} />
    </Link>
  );
}
