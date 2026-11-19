import "server-only";
import Parser from "rss-parser";
import { hashUrl } from "./normalize-url";
import { FEED_SOURCES, type FeedSource } from "./sources";

export type FeedItem = {
  source: string;
  url: string;
  urlHash: string;
  titleOriginal: string;
  author: string | null;
  summary: string;
  publishedAt: Date;
};

const FETCH_TIMEOUT_MS = 10_000;
const SUMMARY_MAX = 300;

// TechCrunch(Cloudflare)는 기본 UA를 차단하므로 브라우저형 UA와 Accept 헤더가 필요하다.
const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
};

const parser = new Parser();

function toPlainText(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#8217;/g, "'")
    .replace(/The post [\s\S]* appeared first on [\s\S]*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text: string) {
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX - 1)}…` : text;
}

/** 한 소스의 피드를 가져와 공통 형태로 변환. 실패하면 throw. */
async function fetchFeed(source: FeedSource): Promise<FeedItem[]> {
  const res = await fetch(source.url, {
    headers: REQUEST_HEADERS,
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${source.name} HTTP ${res.status}`);

  const feed = await parser.parseString(await res.text());
  const items: FeedItem[] = [];

  for (const entry of feed.items) {
    const link = entry.link?.trim();
    const title = entry.title?.trim();
    const date = entry.isoDate ?? entry.pubDate;
    const publishedAt = date ? new Date(date) : null;
    if (!link || !title || !publishedAt || Number.isNaN(publishedAt.getTime())) {
      continue; // 필수 정보가 없는 항목은 건너뛴다
    }

    let urlHash: string;
    try {
      urlHash = hashUrl(link);
    } catch {
      continue; // 잘못된 URL
    }

    const raw = entry.contentSnippet ?? entry.summary ?? entry.content ?? "";
    items.push({
      source: source.name,
      url: link,
      urlHash,
      titleOriginal: toPlainText(title),
      author: entry.creator?.trim() || null,
      summary: truncate(toPlainText(raw)),
      publishedAt,
    });
  }
  return items;
}

/** 모든 소스를 병렬로 가져온다. 일부 실패해도 성공한 소스의 기사는 반환한다. */
export async function fetchAllFeeds(): Promise<{
  items: FeedItem[];
  failedSources: string[];
}> {
  const results = await Promise.allSettled(FEED_SOURCES.map(fetchFeed));
  const items: FeedItem[] = [];
  const failedSources: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") items.push(...r.value);
    else failedSources.push(FEED_SOURCES[i].name);
  });
  return { items, failedSources };
}
