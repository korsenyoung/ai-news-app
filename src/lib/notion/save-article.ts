import "server-only";

const NOTION_VERSION = "2022-06-28";
// 노션 rich_text 한 덩어리의 최대 길이
const MAX_TEXT = 2000;

export type NotionArticle = {
  titleKo: string;
  summaryKo: string;
  categoryName: string;
  url: string;
  publishedAt: Date | null;
};

const clip = (s: string) => (s.length > MAX_TEXT ? s.slice(0, MAX_TEXT - 1) + "…" : s);
const text = (s: string) => [{ type: "text", text: { content: clip(s) } }];

/** 노션 DB(NOTION_DATABASE_ID)에 뉴스 한 건을 행으로 추가하고 페이지 ID를 반환한다. */
export async function saveArticleToNotion(article: NotionArticle): Promise<string> {
  const token = process.env.NOTION_API_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!token || !databaseId) throw new Error("notion env missing");

  const properties: Record<string, unknown> = {
    제목: { title: text(article.titleKo) },
    요약: { rich_text: text(article.summaryKo) },
    카테고리: { rich_text: text(article.categoryName) },
    "원문 링크": { url: article.url },
    저장일: { date: { start: new Date().toISOString() } },
  };
  if (article.publishedAt) {
    properties["발행일"] = { date: { start: article.publishedAt.toISOString() } };
  }

  const res = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ parent: { database_id: databaseId }, properties }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`notion ${res.status}`);
  const page = (await res.json()) as { id: string };
  return page.id;
}

/**
 * 노션 페이지를 삭제한다. Notion API에는 영구 삭제가 없어 휴지통으로 보내며(보관 처리),
 * 노션이 휴지통 항목을 30일 뒤 자동으로 완전 삭제한다. 이미 없는 페이지(404)는 성공으로 본다.
 */
export async function deleteNotionPage(pageId: string): Promise<void> {
  const token = process.env.NOTION_API_TOKEN;
  if (!token) throw new Error("notion env missing");

  const res = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ archived: true }),
    cache: "no-store",
  });
  if (!res.ok && res.status !== 404) throw new Error(`notion ${res.status}`);
}
