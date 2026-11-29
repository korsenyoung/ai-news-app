import "server-only";
import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "./index";
import { articles, categories, type NewArticle } from "./schema";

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

export const DEFAULT_CATEGORIES = [
  "모델/연구",
  "제품/서비스",
  "투자/비즈니스",
  "규제/윤리",
  "기타",
] as const;
export const FALLBACK_CATEGORY = "기타";

/** 첫 로그인 시 기본 카테고리 생성 (unique(userId,name)으로 멱등) */
export async function seedDefaultCategories(userId: string) {
  await db
    .insert(categories)
    .values(DEFAULT_CATEGORIES.map((name) => ({ userId, name })))
    .onConflictDoNothing();
}

function isUniqueViolation(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code === "23505" || err?.cause?.code === "23505";
}

export type MutationResult = { ok: true } | { ok: false; error: string };

export async function createCategory(
  userId: string,
  name: string,
): Promise<MutationResult> {
  try {
    await db.insert(categories).values({ userId, name });
    return { ok: true };
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: "이미 있는 카테고리예요" };
    throw e;
  }
}

export async function renameCategory(
  userId: string,
  id: number,
  name: string,
): Promise<MutationResult> {
  const [target] = await db
    .select({ name: categories.name })
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, userId)));
  if (!target) return { ok: false, error: "카테고리를 찾을 수 없어요" };
  if (target.name === FALLBACK_CATEGORY)
    return { ok: false, error: "'기타'는 수정할 수 없어요" };
  try {
    await db
      .update(categories)
      .set({ name })
      .where(and(eq(categories.id, id), eq(categories.userId, userId)));
    return { ok: true };
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: "이미 있는 카테고리예요" };
    throw e;
  }
}

/** 카테고리 삭제: 소속 뉴스는 '기타'로 옮긴 뒤 삭제 (neon-http는 트랜잭션 미지원 → batch) */
export async function deleteCategory(
  userId: string,
  id: number,
): Promise<MutationResult> {
  const rows = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.userId, userId));
  const target = rows.find((c) => c.id === id);
  const fallback = rows.find((c) => c.name === FALLBACK_CATEGORY);
  if (!target) return { ok: false, error: "카테고리를 찾을 수 없어요" };
  if (target.name === FALLBACK_CATEGORY)
    return { ok: false, error: "'기타'는 삭제할 수 없어요" };
  if (!fallback) return { ok: false, error: "'기타' 카테고리가 없어요" };

  await db.batch([
    db
      .update(articles)
      .set({ categoryId: fallback.id })
      .where(and(eq(articles.userId, userId), eq(articles.categoryId, id))),
    db
      .delete(categories)
      .where(and(eq(categories.id, id), eq(categories.userId, userId))),
  ]);
  return { ok: true };
}

/** 후보 urlHash 중 이미 저장된 것 */
export async function getExistingUrlHashes(userId: string, hashes: string[]) {
  if (hashes.length === 0) return new Set<string>();
  const rows = await db
    .select({ urlHash: articles.urlHash })
    .from(articles)
    .where(and(eq(articles.userId, userId), inArray(articles.urlHash, hashes)));
  return new Set(rows.map((r) => r.urlHash));
}

/** 사용자의 '기타' 카테고리 id (없으면 기본 카테고리를 시딩) */
export async function getFallbackCategoryId(userId: string) {
  const find = async () => {
    const [row] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(eq(categories.userId, userId), eq(categories.name, FALLBACK_CATEGORY)),
      );
    return row?.id;
  };
  const existing = await find();
  if (existing) return existing;
  await seedDefaultCategories(userId);
  return find();
}

export type NewArticleInput = Omit<NewArticle, "id" | "userId" | "savedAt">;

/** 뉴스 저장. (userId, urlHash) 충돌은 건너뛰고 실제 저장된 건수를 반환 */
export async function insertArticles(userId: string, rows: NewArticleInput[]) {
  if (rows.length === 0) return 0;
  const inserted = await db
    .insert(articles)
    .values(rows.map((r) => ({ ...r, userId })))
    .onConflictDoNothing({ target: [articles.userId, articles.urlHash] })
    .returning({ id: articles.id });
  return inserted.length;
}

/** 뉴스를 DB에서 완전히 삭제한다. 삭제된 행이 있으면 true */
export async function deleteArticle(userId: string, id: number) {
  const deleted = await db
    .delete(articles)
    .where(and(eq(articles.id, id), eq(articles.userId, userId)))
    .returning({ id: articles.id });
  return deleted.length > 0;
}

/** 노션 저장 대상 뉴스 한 건 (카테고리 이름 포함) */
export async function getArticleForNotion(userId: string, id: number) {
  const [row] = await db
    .select({
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      url: articles.url,
      publishedAt: articles.publishedAt,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .innerJoin(categories, eq(categories.id, articles.categoryId))
    .where(and(eq(articles.id, id), eq(articles.userId, userId)));
  return row;
}

export async function setNotionPageId(
  userId: string,
  id: number,
  notionPageId: string | null,
) {
  await db
    .update(articles)
    .set({ notionPageId })
    .where(and(eq(articles.id, id), eq(articles.userId, userId)));
}

export const PAGE_SIZE = 9;

/** 제목(한국어·원문)·요약·출처·작성자에서 키워드를 찾는 조건 (LIKE 와일드카드는 이스케이프) */
function searchCondition(query?: string) {
  const q = query?.trim();
  if (!q) return undefined;
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    ilike(articles.titleKo, pattern),
    ilike(articles.titleOriginal, pattern),
    ilike(articles.summaryKo, pattern),
    ilike(articles.source, pattern),
    ilike(articles.author, pattern),
  );
}

/** 검색 조건에 맞는 뉴스 개수 (페이지 수 계산용) */
export async function getArticleCount(
  userId: string,
  categoryId?: number,
  query?: string,
) {
  const [row] = await db
    .select({ n: count() })
    .from(articles)
    .where(
      and(
        eq(articles.userId, userId),
        categoryId ? eq(articles.categoryId, categoryId) : undefined,
        searchCondition(query),
      ),
    );
  return row?.n ?? 0;
}

/**
 * 사용자의 뉴스를 가져온 순서의 최신순으로 조회 (선택적으로 카테고리 필터, 1부터 시작하는 페이지).
 * 한 번의 '뉴스 가져오기'로 저장된 기사는 savedAt이 같으므로 한 묶음으로 묶이고,
 * 가장 최근에 가져온 묶음이 1페이지가 된다. 묶음 안에서는 발행일 최신순.
 */
export async function getArticles(
  userId: string,
  categoryId?: number,
  page = 1,
  query?: string,
) {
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
        searchCondition(query),
      ),
    )
    .orderBy(desc(articles.savedAt), sql`${articles.publishedAt} desc nulls last`)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
}
