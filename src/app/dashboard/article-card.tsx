import type { getArticles } from "@/db/queries";
import { ArticleActions } from "./article-actions";
import { focusRing } from "./ui";

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function formatDate(date: Date) {
  // "2026. 11. 20." → "2026.11.20"
  return dateFormatter.format(date).replace(/\.\s*/g, ".").replace(/\.$/, "");
}

export type ArticleItem = Awaited<ReturnType<typeof getArticles>>[number];

export function ArticleCard({ article }: { article: ArticleItem }) {
  const date = article.publishedAt ?? article.savedAt;
  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <span className="w-fit shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          {article.categoryName}
        </span>
        <span className="truncate text-xs text-slate-500 dark:text-slate-400">
          {article.source}
        </span>
      </div>
      <h2 className="line-clamp-2 break-words text-base font-semibold leading-snug">
        {article.titleKo}
      </h2>
      <p className="line-clamp-3 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {article.summaryKo}
      </p>
      {/* 좁은 화면에서는 줄바꿈되어 요소가 겹치지 않는다 */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 border-t border-slate-200 pt-1 dark:border-slate-800">
        <time
          dateTime={date.toISOString()}
          className="text-xs text-slate-500 dark:text-slate-400"
        >
          {formatDate(date)}
        </time>
        <div className="flex flex-wrap items-center gap-x-1">
          {article.notionPageId && (
            <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
              ✓ 저장됨
            </span>
          )}
          {/* 터치하기 쉽도록 모바일에서 높이 40px 확보 */}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-10 items-center rounded px-2 text-sm text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 ${focusRing}`}
          >
            원문보기 ↗
          </a>
          <ArticleActions id={article.id} />
        </div>
      </div>
    </article>
  );
}
