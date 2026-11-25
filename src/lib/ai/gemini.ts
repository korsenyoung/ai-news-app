import "server-only";
import { GoogleGenAI, Type } from "@google/genai";

export type ArticleInput = {
  title: string;
  summary: string;
  source: string;
};

export type ArticleAnalysis = {
  titleKo: string;
  summaryKo: string;
  /** 사용자 카테고리 중 하나. 맞는 것이 없으면 호출 측에서 '기타'로 처리한다. */
  category: string;
};

/** 무료 티어 한도 때문에 호출 수를 줄이되, 응답이 잘리지 않도록 청크로 나눈다. */
const CHUNK_SIZE = 20;
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export class GeminiRateLimitError extends Error {}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenAI({ apiKey });
}

function isRateLimit(e: unknown) {
  const err = e as { status?: number; code?: number; message?: string };
  return (
    err?.status === 429 ||
    err?.code === 429 ||
    /RESOURCE_EXHAUSTED|\b429\b/.test(err?.message ?? "")
  );
}

function isOverloaded(e: unknown) {
  const err = e as { status?: number; message?: string };
  return err?.status === 503 || /UNAVAILABLE/.test(err?.message ?? "");
}

/** 일시적 과부하(503)는 짧게 대기 후 최대 2회 재시도한다. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= 2 || !isOverloaded(e)) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
}

async function analyzeChunk(
  client: GoogleGenAI,
  chunk: ArticleInput[],
  categories: string[],
): Promise<(ArticleAnalysis | null)[]> {
  const payload = chunk.map((a, index) => ({
    index,
    source: a.source,
    title: a.title,
    summary: a.summary,
  }));

  const response = await client.models.generateContent({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    contents:
      `다음은 해외 AI 뉴스 기사 목록(JSON)이다. 각 기사에 대해:\n` +
      `1. title을 자연스러운 한국어 제목으로 번역한다. (고유명사·제품명은 원문 유지)\n` +
      `2. title과 summary를 바탕으로 한국어로 1~2문장(120자 이내) 요약한다. 없는 내용을 지어내지 않는다.\n` +
      `3. category는 반드시 다음 중 하나로 정확히 쓴다: ${JSON.stringify(categories)}. 맞는 것이 없으면 "기타".\n` +
      `입력 기사와 같은 개수·같은 index로 응답한다.\n\n` +
      JSON.stringify(payload),
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            index: { type: Type.INTEGER },
            titleKo: { type: Type.STRING },
            summaryKo: { type: Type.STRING },
            category: { type: Type.STRING },
          },
          required: ["index", "titleKo", "summaryKo", "category"],
        },
      },
    },
  });

  const parsed: unknown = JSON.parse(response.text ?? "[]");
  const results: (ArticleAnalysis | null)[] = chunk.map(() => null);
  if (!Array.isArray(parsed)) return results;

  for (const row of parsed) {
    const r = row as Partial<ArticleAnalysis> & { index?: number };
    if (
      Number.isInteger(r.index) &&
      r.index! >= 0 &&
      r.index! < chunk.length &&
      typeof r.titleKo === "string" &&
      r.titleKo.trim() &&
      typeof r.summaryKo === "string" &&
      r.summaryKo.trim() &&
      typeof r.category === "string"
    ) {
      results[r.index!] = {
        titleKo: r.titleKo.trim(),
        summaryKo: r.summaryKo.trim(),
        category: r.category.trim(),
      };
    }
  }
  return results;
}

/**
 * 기사들을 Gemini로 번역·요약·분류한다. 입력과 같은 길이의 배열을 반환하며,
 * 실패했거나 응답에 빠진 기사는 null이다. (부분 실패해도 앱은 계속 동작)
 */
export async function analyzeArticles(
  articles: ArticleInput[],
  categories: string[],
): Promise<{ results: (ArticleAnalysis | null)[]; rateLimited: boolean }> {
  const results: (ArticleAnalysis | null)[] = articles.map(() => null);
  let rateLimited = false;
  if (articles.length === 0) return { results, rateLimited };

  const client = getClient();
  for (let start = 0; start < articles.length; start += CHUNK_SIZE) {
    const chunk = articles.slice(start, start + CHUNK_SIZE);
    try {
      const out = await withRetry(() => analyzeChunk(client, chunk, categories));
      out.forEach((r, i) => (results[start + i] = r));
    } catch (e) {
      if (isRateLimit(e)) {
        rateLimited = true;
        break; // 한도 초과 시 남은 청크는 호출하지 않는다.
      }
      // 그 밖의 오류는 해당 청크만 건너뛴다.
    }
  }
  return { results, rateLimited };
}
