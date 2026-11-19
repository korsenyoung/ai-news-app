import "server-only";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { db } from "./index";
import { articles, categories } from "./schema";

/** 사용자의 카테고리와 카테고리별 뉴스 개수 (생성순) */
export async function getCategoriesWithCount(userId: string) {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      count: count(articles.id),
    })
    .from(categories)
    .leftJoin(
      articles,
      and(eq(articles.categoryId, categories.id), eq(articles.userId, userId)),
    )
    .where(eq(categories.userId, userId))
    .groupBy(categories.id)
    .orderBy(categories.id);
}

/** 사용자의 뉴스를 발행일 최신순으로 조회 (선택적으로 카테고리 필터) */
export async function getArticles(userId: string, categoryId?: number) {
  return db
    .select({
      id: articles.id,
      url: articles.url,
      source: articles.source,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      savedAt: articles.savedAt,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .innerJoin(categories, eq(categories.id, articles.categoryId))
    .where(
      and(
        eq(articles.userId, userId),
        categoryId ? eq(articles.categoryId, categoryId) : undefined,
      ),
    )
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.savedAt))
    .limit(100);
}
