import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import {
  FALLBACK_CATEGORY,
  getArticles,
  getCategoriesWithCount,
  seedDefaultCategories,
} from "@/db/queries";
import { ArticleCard } from "./article-card";
import { AddCategory } from "./category-add";
import { CategoryChip } from "./category-chip";
import { CategoryMenu } from "./category-menu";
import { EmptyAll, EmptyCategory } from "./empty-state";
import { DashboardSkeleton } from "./skeleton";

export const metadata: Metadata = { title: "대시보드 · AI 뉴스 수집기" };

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

  const { category } = await searchParams;
  const requestedId = Number(Array.isArray(category) ? category[0] : category);
  const hasRequestedId = Number.isInteger(requestedId) && requestedId > 0;

  // 두 쿼리는 서로 의존하지 않으므로 병렬로 조회한다.
  const [initialCategories, filtered] = await Promise.all([
    getCategoriesWithCount(userId),
    getArticles(userId, hasRequestedId ? requestedId : undefined),
  ]);

  // 첫 로그인: 기본 카테고리를 시딩한다 (멱등).
  let categoryList = initialCategories;
  if (categoryList.length === 0) {
    await seedDefaultCategories(userId);
    categoryList = await getCategoriesWithCount(userId);
  }

  const selected = categoryList.find((c) => c.id === requestedId);
  // 존재하지 않는 카테고리 id는 "전체"로 취급한다.
  const articleList =
    hasRequestedId && !selected ? await getArticles(userId) : filtered;
  const total = categoryList.reduce((sum, c) => sum + c.count, 0);

  return (
    <>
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

      {articleList.length === 0 ? (
        selected ? (
          <EmptyCategory />
        ) : (
          <EmptyAll />
        )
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
