CREATE TABLE "articles" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "articles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"userId" text NOT NULL,
	"urlHash" text NOT NULL,
	"url" text NOT NULL,
	"source" text NOT NULL,
	"titleOriginal" text NOT NULL,
	"titleKo" text NOT NULL,
	"summaryKo" text NOT NULL,
	"categoryId" integer NOT NULL,
	"publishedAt" timestamp with time zone,
	"notionPageId" text,
	"savedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "articles_user_url_hash_unique" UNIQUE("userId","urlHash")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_user_name_unique" UNIQUE("userId","name")
);
--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_categoryId_categories_id_fk" FOREIGN KEY ("categoryId") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "articles_user_category_idx" ON "articles" USING btree ("userId","categoryId");--> statement-breakpoint
CREATE INDEX "articles_user_published_idx" ON "articles" USING btree ("userId","publishedAt" DESC NULLS LAST);