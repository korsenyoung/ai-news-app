import Link from "next/link";
import { focusRing } from "./ui";

const SIBLINGS = 2;

/** 첫·마지막 페이지와 현재 페이지 ±2를 항상 표시하고, 번호가 이어지지 않는 곳에는 "…"를 넣는다. */
export function getPageItems(current: number, total: number) {
  const pages = new Set<number>([1, total]);
  for (let p = current - SIBLINGS; p <= current + SIBLINGS; p++) {
    if (p >= 1 && p <= total) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);

  const items: (number | "ellipsis")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push("ellipsis");
    items.push(p);
  });
  return items;
}

const base =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm transition-colors sm:h-9 sm:min-w-9";
const idle =
  "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800";
const disabled =
  "cursor-not-allowed border-slate-200 bg-white text-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600";

function Step({
  label,
  href,
  off,
}: {
  label: string;
  href: string;
  off: boolean;
}) {
  return off ? (
    <span aria-disabled="true" className={`${base} ${disabled}`}>
      {label}
    </span>
  ) : (
    <Link href={href} className={`${base} ${idle} ${focusRing}`}>
      {label}
    </Link>
  );
}

export function Pagination({
  current,
  total,
  hrefFor,
}: {
  current: number;
  total: number;
  hrefFor: (page: number) => string;
}) {
  if (total <= 1) return null;
  const first = current === 1;
  const last = current === total;

  return (
    <nav
      aria-label="페이지"
      className="mt-8 flex flex-wrap items-center justify-center gap-1.5"
    >
      <Step label="처음" href={hrefFor(1)} off={first} />
      <Step label="이전" href={hrefFor(Math.max(1, current - 1))} off={first} />

      {getPageItems(current, total).map((item, i) =>
        item === "ellipsis" ? (
          <span
            key={`e${i}`}
            aria-hidden
            className="px-1 text-sm text-slate-400 dark:text-slate-500"
          >
            …
          </span>
        ) : item === current ? (
          <span
            key={item}
            aria-current="page"
            className={`${base} border-sky-300 bg-sky-100 font-medium text-sky-800 dark:border-sky-700 dark:bg-sky-900/50 dark:text-sky-200`}
          >
            {item}
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-label={`${item}페이지`}
            className={`${base} ${idle} ${focusRing}`}
          >
            {item}
          </Link>
        ),
      )}

      <Step label="다음" href={hrefFor(Math.min(total, current + 1))} off={last} />
      <Step label="마지막" href={hrefFor(total)} off={last} />
    </nav>
  );
}
