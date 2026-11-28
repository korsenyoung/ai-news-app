"use server";

import { refresh } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import {
  createCategory,
  deleteArticle,
  deleteCategory,
  getCategoriesWithCount,
  getExistingUrlHashes,
  getArticleForNotion,
  getFallbackCategoryId,
  insertArticles,
  PAGE_SIZE,
  renameCategory,
  setNotionPageId,
  type MutationResult,
} from "@/db/queries";
import { analyzeArticles, type ArticleAnalysis } from "@/lib/ai/gemini";
import { deleteNotionPage, saveArticleToNotion } from "@/lib/notion/save-article";
import { fetchAllFeeds } from "@/lib/rss/fetch-feeds";

const MAX_NAME = 30;
const IMPORT_WINDOW_MS = 24 * 60 * 60 * 1000;
/** 한 번 클릭에 가져오는 건수. 페이지 크기와 같아 한 번의 가져오기가 한 페이지가 된다. */
const IMPORT_BATCH_SIZE = PAGE_SIZE;

export type ImportResult =
  | { ok: true; added: number; failedSources: string[]; aiNote?: string }
  | { ok: false; error: string };

const RATE_LIMITED_NOTE =
  "AI 요청 한도(무료 티어)를 넘어 일부 뉴스는 번역·요약 없이 저장했어요. 잠시 후 다시 시도해 주세요";
const AI_FAILED_NOTE = "일부 뉴스는 번역·요약에 실패해 원문 그대로 저장했어요";

/** 지난 24시간의 RSS 기사 중 URL이 중복되지 않는 새 기사를 모두 저장한다. (번역·분류는 Gemini 단계에서 채운다) */
export async function importNews(): Promise<ImportResult> {
  const { userId } = await auth();
  if (!userId) return { ok: false, error: "로그인이 필요해요" };

  try {
    const { items, failedSources } = await fetchAllFeeds();
    if (failedSources.length > 0 && items.length === 0) {
      return {
        ok: false,
        error: "뉴스를 가져오지 못했어요. 잠시 후 다시 시도해 주세요",
      };
    }

    // 최근 24시간, 같은 실행 내 중복 제거, 최신순
    const cutoff = Date.now() - IMPORT_WINDOW_MS;
    const unique = new Map<string, (typeof items)[number]>();
    for (const item of items) {
      if (item.publishedAt.getTime() >= cutoff && !unique.has(item.urlHash)) {
        unique.set(item.urlHash, item);
      }
    }
    const recent = [...unique.values()].sort(
      (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime(),
    );

    // URL(정규화 해시) 기준으로 이미 저장된 기사 제외
    const existing = await getExistingUrlHashes(
      userId,
      recent.map((i) => i.urlHash),
    );
    // 한 번에 최신 기사부터 IMPORT_BATCH_SIZE건만 가져온다. 나머지는 다음 클릭에서 가져온다.
    const fresh = recent
      .filter((i) => !existing.has(i.urlHash))
      .slice(0, IMPORT_BATCH_SIZE);

    let added = 0;
    let aiNote: string | undefined;
    if (fresh.length > 0) {
      const fallbackId = await getFallbackCategoryId(userId);
      if (!fallbackId) throw new Error("fallback category missing");
      const categoryRows = await getCategoriesWithCount(userId);
      const categoryIdByName = new Map(categoryRows.map((c) => [c.name, c.id]));

      // Gemini로 번역·요약·분류. 실패하면 임시값(원문 제목, RSS 요약, '기타')으로 저장한다.
      let analyses: (ArticleAnalysis | null)[] = fresh.map(() => null);
      try {
        const out = await analyzeArticles(
          fresh.map((i) => ({
            title: i.titleOriginal,
            summary: i.summary,
            source: i.source,
          })),
          categoryRows.map((c) => c.name),
        );
        analyses = out.results;
        if (out.rateLimited) aiNote = RATE_LIMITED_NOTE;
      } catch {
        // API 키 누락 등
      }
      if (!aiNote && analyses.some((a) => !a)) aiNote = AI_FAILED_NOTE;

      added = await insertArticles(
        userId,
        fresh.map((i, idx) => {
          const a = analyses[idx];
          return {
            urlHash: i.urlHash,
            url: i.url,
            source: i.source,
            author: i.author,
            titleOriginal: i.titleOriginal,
            titleKo: a?.titleKo ?? i.titleOriginal,
            summaryKo: a?.summaryKo ?? i.summary,
            categoryId: (a && categoryIdByName.get(a.category)) || fallbackId,
            publishedAt: i.publishedAt,
          };
        }),
      );
    }

    if (added > 0) refresh();
    return { ok: true, added, failedSources, aiNote };
  } catch {
    return {
      ok: false,
      error: "뉴스를 가져오지 못했어요. 잠시 후 다시 시도해 주세요",
    };
  }
}

function validateName(raw: string): { name: string } | { error: string } {
  const name = raw.trim();
  if (!name) return { error: "이름을 입력해 주세요" };
  if (name.length > MAX_NAME) return { error: `${MAX_NAME}자 이하로 입력해 주세요` };
  return { name };
}

async function requireUserId() {
  const { userId } = await auth();
  return userId;
}

const UNAUTHORIZED: MutationResult = { ok: false, error: "로그인이 필요해요" };
const FAILED: MutationResult = {
  ok: false,
  error: "문제가 생겼어요. 잠시 후 다시 시도해 주세요",
};

async function run(fn: (userId: string) => Promise<MutationResult>) {
  const userId = await requireUserId();
  if (!userId) return UNAUTHORIZED;
  try {
    const result = await fn(userId);
    if (result.ok) refresh();
    return result;
  } catch {
    return FAILED;
  }
}

export async function addCategory(rawName: string): Promise<MutationResult> {
  const v = validateName(String(rawName));
  if ("error" in v) return { ok: false, error: v.error };
  return run((userId) => createCategory(userId, v.name));
}

export async function renameCategoryAction(
  id: number,
  rawName: string,
): Promise<MutationResult> {
  const v = validateName(String(rawName));
  if ("error" in v) return { ok: false, error: v.error };
  if (!Number.isInteger(id)) return FAILED;
  return run((userId) => renameCategory(userId, id, v.name));
}

const NOTION_DELETE_FAILED =
  "노션에서 삭제하지 못했어요. 잠시 후 다시 시도해 주세요";

/** 뉴스를 화면과 DB(Neon)에서 완전히 삭제한다. 노션에 저장된 뉴스는 노션에서도 삭제한다. */
export async function deleteArticleAction(id: number): Promise<MutationResult> {
  if (!Number.isInteger(id)) return FAILED;
  return run(async (userId) => {
    const article = await getArticleForNotion(userId, id);
    if (!article) return { ok: false, error: "이미 삭제된 뉴스예요" };
    if (article.notionPageId) {
      try {
        await deleteNotionPage(article.notionPageId);
      } catch {
        return { ok: false, error: NOTION_DELETE_FAILED };
      }
    }
    const ok = await deleteArticle(userId, id);
    return ok ? { ok: true } : { ok: false, error: "이미 삭제된 뉴스예요" };
  });
}

/** 노션에 저장된 뉴스를 노션에서 삭제하고 저장 상태를 해제한다. 뉴스 카드는 남는다. */
export async function unsaveArticleAction(id: number): Promise<MutationResult> {
  if (!Number.isInteger(id)) return FAILED;
  return run(async (userId) => {
    const article = await getArticleForNotion(userId, id);
    if (!article) return { ok: false, error: "뉴스를 찾을 수 없어요" };
    if (article.notionPageId) {
      try {
        await deleteNotionPage(article.notionPageId);
      } catch {
        return { ok: false, error: NOTION_DELETE_FAILED };
      }
      await setNotionPageId(userId, id, null);
    }
    return { ok: true };
  });
}

/** 뉴스를 노션 데이터베이스에 저장하고 notionPageId를 기록한다. 이미 저장된 뉴스는 다시 저장하지 않는다. */
export async function saveArticleToNotionAction(id: number): Promise<MutationResult> {
  if (!Number.isInteger(id)) return FAILED;
  const userId = await requireUserId();
  if (!userId) return UNAUTHORIZED;
  try {
    const article = await getArticleForNotion(userId, id);
    if (!article) return { ok: false, error: "뉴스를 찾을 수 없어요" };
    if (article.notionPageId) return { ok: true };
    let pageId: string;
    try {
      pageId = await saveArticleToNotion(article);
    } catch {
      return { ok: false, error: "노션에 저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
    }
    await setNotionPageId(userId, id, pageId);
    refresh();
    return { ok: true };
  } catch {
    return FAILED;
  }
}

export async function deleteCategoryAction(id: number): Promise<MutationResult> {
  if (!Number.isInteger(id)) return FAILED;
  return run((userId) => deleteCategory(userId, id));
}
