import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { getArticles, getCategoriesWithCount } from "@/db/queries";
import { ArticleCard } from "./article-card";
import { CategoryChip } from "./category-chip";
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
  const [categoryList, filtered] = await Promise.all([
    getCategoriesWithCount(userId),
    getArticles(userId, hasRequestedId ? requestedId : undefined),
  ]);

  const selected = categoryList.find((c) => c.id === requestedId);
  // 존재하지 않는 카테고리 id는 "전체"로 취급한다.
  const articleList =
    hasRequestedId && !selected ? await getArticles(userId) : filtered;
  const total = categoryList.reduce((sum, c) => sum + c.count, 0);

  return (
    <>
      {categoryList.length > 0 && (
        <div className="relative mb-6">
          <nav
            role="group"
            aria-label="카테고리"
            className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
          >
            <CategoryChip
              href="/dashboard"
              active={!selected}
              label="전체"
              count={total}
            />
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
          {/* 모바일에서 오른쪽에 칩이 더 있다는 힌트 */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-50 to-transparent md:hidden dark:from-slate-950"
          />
        </div>
      )}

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
