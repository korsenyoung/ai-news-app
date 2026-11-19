import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { getArticles, getCategoriesWithCount } from "@/db/queries";

export const metadata: Metadata = { title: "대시보드 · AI 뉴스 수집기" };

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950";

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="flex-1 bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/dashboard"
            className={`rounded text-lg font-bold tracking-tight ${focusRing}`}
          >
            AI 뉴스 수집기
          </Link>
          <UserButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  // 로그인 화면은 홈(/)의 모달이므로 비로그인 사용자는 홈으로 보낸다.
  const { userId } = await auth();
  if (!userId) redirect("/");
  const { category } = await searchParams;

  const categoryList = await getCategoriesWithCount(userId);
  const requestedId = Number(Array.isArray(category) ? category[0] : category);
  const selected = categoryList.find((c) => c.id === requestedId);

  const articleList = await getArticles(userId, selected?.id);
  const total = categoryList.reduce((sum, c) => sum + c.count, 0);

  return (
    <>
      <nav
        role="group"
        aria-label="카테고리"
        className="mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
      >
        <CategoryChip href="/dashboard" active={!selected} label="전체" count={total} />
        {categoryList.map((c) => (
          <CategoryChip
            key={c.id}
            href={`/dashboard?category=${c.id}`}
            active={selected?.id === c.id}
            label={c.name}
            count={c.count}
          />
        ))}
      </nav>

      {articleList.length === 0 ? (
        <p className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
          {selected ? "이 카테고리에는 뉴스가 없어요" : "아직 가져온 뉴스가 없어요"}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {articleList.map((a) => (
            <li key={a.id}>
              <ArticleCard article={a} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CategoryChip({
  href,
  active,
  label,
  count,
}: {
  href: string;
  active: boolean;
  label: string;
  count: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${focusRing} ${
        active
          ? "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500"
          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      {label}
      <span className="ml-1.5 text-xs opacity-70">{count}</span>
    </Link>
  );
}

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

type ArticleItem = Awaited<ReturnType<typeof getArticles>>[number];

function ArticleCard({ article }: { article: ArticleItem }) {
  const date = article.publishedAt ?? article.savedAt;
  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <span className="w-fit rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
          {article.categoryName}
        </span>
        <span className="truncate text-xs text-slate-500 dark:text-slate-400">
          {article.source}
        </span>
      </div>
      <h2 className="line-clamp-2 text-base font-semibold leading-snug">
        {article.titleKo}
      </h2>
      <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {article.summaryKo}
      </p>
      <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
        <time
          dateTime={date.toISOString()}
          className="text-xs text-slate-500 dark:text-slate-400"
        >
          {formatDate(date)}
        </time>
        <div className="flex items-center gap-3">
          {article.notionPageId && (
            <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
              ✓ 저장됨
            </span>
          )}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded text-sm text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 ${focusRing}`}
          >
            원문보기 ↗
          </a>
        </div>
      </div>
    </article>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="불러오는 중">
      <div className="mb-6 flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-9 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}
