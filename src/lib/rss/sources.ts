/** 뉴스 가져오기에 쓰는 고정 RSS 소스 (소스 추가·관리 UI는 범위 제외) */
export const FEED_SOURCES = [
  {
    name: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    name: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
] as const;

export type FeedSource = (typeof FEED_SOURCES)[number];
