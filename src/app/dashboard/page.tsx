import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import {
  FALLBACK_CATEGORY,
  PAGE_SIZE,
  getArticleCount,
  getArticles,
  getCategoriesWithCount,
  seedDefaultCategories,
} from "@/db/queries";
import { ArticleCard } from "./article-card";
import { AddCategory } from "./category-add";
import { CategoryChip } from "./category-chip";
import { CategoryMenu } from "./category-menu";
import { EmptyAll, EmptyCategory, EmptySearch } from "./empty-state";
import { Pagination } from "./pagination";
import { SearchForm } from "./search-form";
import { DashboardSkeleton } from "./skeleton";

export const metadata: Metadata = { title: "대시보드 · AI NEWS" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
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

  const { category, page, q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100) ?? "";
  const requestedId = Number(Array.isArray(category) ? category[0] : category);
  const hasRequestedId = Number.isInteger(requestedId) && requestedId > 0;
  const rawPage = Number(Array.isArray(page) ? page[0] : page);
  const requestedPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  // 두 쿼리는 서로 의존하지 않으므로 병렬로 조회한다.
  const [initialCategories, firstTry] = await Promise.all([
    getCategoriesWithCount(userId),
    getArticles(
      userId,
      hasRequestedId ? requestedId : undefined,
      requestedPage,
      query,
    ),
  ]);

  // 첫 로그인: 기본 카테고리를 시딩한다 (멱등).
  let categoryList = initialCategories;
  if (categoryList.length === 0) {
    await seedDefaultCategories(userId);
    categoryList = await getCategoriesWithCount(userId);
  }

  const selected = categoryList.find((c) => c.id === requestedId);
  const total = categoryList.reduce((sum, c) => sum + c.count, 0);

  // 존재하지 않는 카테고리 id는 "전체"로, 범위를 벗어난 페이지는 마지막 페이지로 취급한다.
  // 검색 중에는 검색 결과 개수로 페이지 수를 계산한다.
  const itemCount = query
    ? await getArticleCount(userId, selected?.id, query)
    : selected
      ? selected.count
      : total;
  const totalPages = Math.max(1, Math.ceil(itemCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const needsRefetch =
    (hasRequestedId && !selected) || currentPage !== requestedPage;
  const articleList = needsRefetch
    ? await getArticles(userId, selected?.id, currentPage, query)
    : firstTry;

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (selected) params.set("category", String(selected.id));
    if (query) params.set("q", query);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  };

  return (
    <>
      <p
        aria-label={`수집된 뉴스 총 ${total}개`}
        className="mb-3 w-fit rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
      >
        총 {total.toLocaleString("ko-KR")}개의 뉴스
      </p>

      <div className="relative mb-6">
        <nav
          role="group"
          aria-label="카테고리"
          className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
        >
          <CategoryChip
            href="/dashboard"
            active={!selected}
            label="전체"
            count={total}
          />
          {categoryList.map((c) => (
            <div key={c.id} className="flex shrink-0 items-center">
              <CategoryChip
                href={`/dashboard?category=${c.id}`}
                active={selected?.id === c.id}
                label={c.name}
                count={c.count}
                color={c.name}
              />
              {c.name !== FALLBACK_CATEGORY && (
                <CategoryMenu
                  id={c.id}
                  name={c.name}
                  active={selected?.id === c.id}
                />
              )}
            </div>
          ))}
          <AddCategory />
        </nav>
        {/* 모바일에서 오른쪽에 칩이 더 있다는 힌트 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-50 to-transparent md:hidden dark:from-slate-950"
        />
      </div>

      <SearchForm key={query} query={query} categoryId={selected?.id} />

      {articleList.length === 0 ? (
        query ? (
          <EmptySearch query={query} categoryId={selected?.id} />
        ) : selected ? (
          <EmptyCategory />
        ) : (
          <EmptyAll />
        )
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {articleList.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} />
              </li>
            ))}
          </ul>
          <Pagination
            current={currentPage}
            total={totalPages}
            hrefFor={pageHref}
          />
        </>
      )}
    </>
  );
}
