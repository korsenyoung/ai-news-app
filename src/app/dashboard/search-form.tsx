import Link from "next/link";
import { focusRing } from "./ui";

/**
 * 키워드 검색 폼. GET 폼이라 '검색' 버튼과 Enter 모두 /dashboard?q=...로 이동한다.
 * 선택한 카테고리는 유지하고 페이지는 1로 돌아간다.
 */
export function SearchForm({
  query,
  categoryId,
}: {
  query: string;
  categoryId?: number;
}) {
  const clearHref = categoryId
    ? `/dashboard?category=${categoryId}`
    : "/dashboard";

  return (
    <form
      action="/dashboard"
      role="search"
      className="mb-6 flex items-center gap-2"
    >
      {categoryId && <input type="hidden" name="category" value={categoryId} />}
      <div className="relative min-w-0 flex-1">
        <svg
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          name="q"
          defaultValue={query}
          maxLength={100}
          placeholder="제목·요약·출처·작성자 검색"
          aria-label="키워드 검색"
          className={`h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 ${focusRing}`}
        />
      </div>
      <button
        type="submit"
        className={`inline-flex h-10 shrink-0 items-center rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 ${focusRing}`}
      >
        검색
      </button>
      {query && (
        <Link
          href={clearHref}
          className={`inline-flex h-10 shrink-0 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 ${focusRing}`}
        >
          초기화
        </Link>
      )}
    </form>
  );
}
