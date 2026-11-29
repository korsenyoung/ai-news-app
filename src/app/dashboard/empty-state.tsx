import Link from "next/link";
import { focusRing } from "./ui";

function NewspaperIcon() {
  return (
    <svg
      className="size-10 text-slate-300 dark:text-slate-700"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 5h13v14H6a2 2 0 0 1-2-2V5Z" />
      <path d="M17 9h3v8a2 2 0 0 1-2 2h-1" />
      <path d="M8 9h5M8 13h5M8 16h3" />
    </svg>
  );
}

/** 뉴스가 하나도 없을 때(카테고리 선택 없음) */
export function EmptyAll() {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-20 text-center">
      <NewspaperIcon />
      <h2 className="text-base font-semibold">아직 가져온 뉴스가 없어요</h2>
      <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        해외 AI 뉴스를 가져오면 한국어로 번역·요약한 카드가 여기에 표시돼요.
      </p>
    </div>
  );
}

/** 선택한 카테고리에만 뉴스가 없을 때 */
export function EmptyCategory() {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-20 text-center">
      <NewspaperIcon />
      <h2 className="text-base font-semibold">
        이 카테고리에는 뉴스가 없어요
      </h2>
      <Link
        href="/dashboard"
        className={`inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 ${focusRing}`}
      >
        전체 보기
      </Link>
    </div>
  );
}

/** 검색 결과가 없을 때 */
export function EmptySearch({
  query,
  categoryId,
}: {
  query: string;
  categoryId?: number;
}) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-20 text-center">
      <NewspaperIcon />
      <h2 className="text-base font-semibold break-all">
        &lsquo;{query}&rsquo; 검색 결과가 없어요
      </h2>
      <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        다른 키워드로 검색해 보세요.
      </p>
      <Link
        href={categoryId ? `/dashboard?category=${categoryId}` : "/dashboard"}
        className={`inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 ${focusRing}`}
      >
        검색 초기화
      </Link>
    </div>
  );
}
