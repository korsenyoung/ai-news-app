import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const categories = pgTable(
  "categories",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text().notNull(), // Clerk user ID
    name: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("categories_user_name_unique").on(t.userId, t.name)],
);

export const articles = pgTable(
  "articles",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text().notNull(), // Clerk user ID
    urlHash: text().notNull(), // 정규화한 원문 URL의 해시 (또는 RSS guid)
    url: text().notNull(),
    source: text().notNull(),
    author: text(), // 원문 기사 작성자 (RSS에 없을 수 있음)
    titleOriginal: text().notNull(),
    titleKo: text().notNull(),
    summaryKo: text().notNull(),
    // 카테고리 삭제 전 소속 뉴스를 '기타'로 옮기는 것은 애플리케이션에서 처리
    categoryId: integer()
      .notNull()
      .references(() => categories.id),
    publishedAt: timestamp({ withTimezone: true }),
    notionPageId: text(), // 값이 있으면 노션에 이미 저장됨
    savedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("articles_user_url_hash_unique").on(t.userId, t.urlHash),
    index("articles_user_category_idx").on(t.userId, t.categoryId),
    index("articles_user_published_idx").on(t.userId, t.publishedAt.desc()),
  ],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
