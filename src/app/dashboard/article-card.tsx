import type { getArticles } from "@/db/queries";
import { ArticleActions, DeleteArticleButton } from "./article-actions";
import { categoryColor, focusRing } from "./ui";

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
  const color = categoryColor(article.categoryName);
  return (
    // isolate: 카드 안의 z-10 요소가 고정 헤더 위로 올라오지 않게 한다.
    <article className="group/card relative isolate flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 pl-6 font-card transition duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:shadow-black/40">
      {/* 카테고리 색 막대: hover·포커스 때 아래로 길어진다 */}
      <span
        aria-hidden
        className={`absolute left-0 top-5 h-6 w-1 rounded-r-full transition-[height] duration-300 ease-out group-focus-within/card:h-[calc(100%-2.5rem)] group-hover/card:h-[calc(100%-2.5rem)] motion-reduce:transition-none ${color.dot}`}
      />
      <DeleteArticleButton id={article.id} />

      <div className="flex min-h-6 items-center gap-2.5 pr-8 text-xs">
        <span className={`shrink-0 rounded-md px-2 py-1 font-semibold ${color.badge}`}>
          {article.categoryName}
        </span>
        <span className="truncate font-medium text-slate-700 dark:text-slate-300">
          {article.source}
        </span>
        <time
          dateTime={date.toISOString()}
          className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400"
        >
          {formatDate(date)}
        </time>
      </div>

      <h2 className="mt-3.5 line-clamp-3 text-lg font-semibold leading-[1.45] tracking-[-0.01em] text-slate-900 [overflow-wrap:anywhere] [word-break:keep-all] dark:text-slate-50">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`rounded hover:text-indigo-700 hover:underline hover:underline-offset-4 dark:hover:text-indigo-300 ${focusRing}`}
        >
          {article.titleKo}
        </a>
      </h2>
      <p className="mb-4 mt-2.5 line-clamp-3 text-sm leading-7 text-slate-600 [overflow-wrap:anywhere] [word-break:keep-all] dark:text-slate-300">
        {article.summaryKo}
      </p>

      {/* 좁은 화면에서는 줄바꿈되어 요소가 겹치지 않는다 */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 border-t border-slate-100 pt-2 dark:border-slate-800">
        {/* 터치하기 쉽도록 높이 40px 확보 */}
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`-ml-2 inline-flex min-h-10 items-center rounded px-2 text-sm font-medium text-slate-600 hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300 ${focusRing}`}
        >
          원문보기 ↗
        </a>
        <div className="-mr-2 flex flex-wrap items-center justify-end gap-x-1">
          <ArticleActions id={article.id} saved={!!article.notionPageId} />
        </div>
      </div>
    </article>
  );
}
