import "server-only";
import { createHash } from "node:crypto";

const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|mc_|ref$)/i;

/** 추적 파라미터·해시·끝 슬래시를 제거해 같은 기사가 같은 URL이 되게 한다. */
export function normalizeUrl(raw: string): string {
  const u = new URL(raw.trim());
  u.hash = "";
  u.protocol = "https:";
  u.hostname = u.hostname.toLowerCase().replace(/^www\./, "");
  for (const key of [...u.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) u.searchParams.delete(key);
  }
  u.searchParams.sort();
  const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, "") : u.pathname;
  return `${u.protocol}//${u.host}${path}${u.search}`;
}

export function hashUrl(raw: string): string {
  return createHash("sha256").update(normalizeUrl(raw)).digest("hex");
}
