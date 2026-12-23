# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

해외 AI 뉴스를 RSS로 수집하고, Gemini API(무료 티어)가 한국어로 번역·요약·카테고리 분류하여 카드 형태로 보여주는 개인용 웹 앱. 마음에 드는 뉴스는 노션에 저장한다. 요구사항의 원본은 `PRD.md`이며, 기능을 구현하기 전에 반드시 참고한다.

**현재 상태**: Clerk 인증까지 구현되었다. `@clerk/nextjs`를 사용하며, `src/proxy.ts`(Next.js 16의 middleware 대체)에 `clerkMiddleware()`를 두고, `layout.tsx`에서 `ClerkProvider`를 `<Suspense>`로 감싸며(`cacheComponents` 대응), `page.tsx`는 `<Show>`로 비로그인 시 로그인/회원가입 모달 버튼(`mode="modal"`), 로그인 시 `UserButton`을 보여준다. 라우트 보호는 미들웨어가 아니라 각 페이지·Route Handler·Server Action에서 `auth()`/`auth.protect()`로 직접 처리한다. Drizzle 스키마(`src/db/schema.ts`: categories, articles)와 Neon 클라이언트(`src/db/index.ts`, neon-http — 트랜잭션 미지원이므로 필요 시 `db.batch` 사용), 초기 마이그레이션(`drizzle/`)까지 작성했고, Neon `ai-news` 프로젝트에 Neon MCP로 직접 적용했다(Drizzle 마이그레이션 이력 테이블에는 기록되지 않았으므로 `db:migrate` 대신 `db:push`를 사용). 샘플 데이터(`userId = 'user_sample_01'`)가 들어 있으며, `.env.local`에는 `DATABASE_URL`이 설정되어 있다. `/dashboard`(`src/app/dashboard/page.tsx`)는 `auth()`로 확인해 비로그인 시 `/`로 리다이렉트하고(로그인/회원가입 후와 로그인 상태의 `/` 접근은 `/dashboard`로 이동)(`/sign-in` 페이지는 없음) `src/db/queries.ts`로 categories·articles를 조회해 가져온 순서 최신순(묶음 안에서는 발행일 최신순) 카드 목록(페이지당 9개, `?page=N`, `pagination.tsx`의 처음/이전/번호/다음/마지막 페이저)과 카테고리 필터 칩(`?category=id`)을 보여준다. 카테고리 바 위에는 수집된 전체 뉴스 수를 보여주는 인디고 배지('총 N개의 뉴스', `getCategoriesWithCount` 합계, 검색·카테고리 필터와 무관)가 있다. 카드 목록 위에는 키워드 검색창(`search-form.tsx`, GET 폼 `?q=`)이 있어 한국어 제목·원문 제목·요약·출처·작성자를 `ilike`로 검색하며(`queries.ts`의 `searchCondition`·`getArticleCount`, 선택한 카테고리 안에서 검색, 페이지 링크에 검색어 유지, 카테고리 칩을 누르면 검색어 초기화, 결과가 없으면 `EmptySearch`), 원문 본문은 DB에 저장하지 않아 검색 대상이 아니다. 카테고리는 `ui.ts`의 `categoryColor()`로 색이 정해져(기본 5개는 이름별 고정, 사용자 카테고리는 이름 해시) 카드 배지와 칩(점·배경·선택 강조)에 적용된다. 화면은 `src/app/dashboard/` 아래 layout(헤더)·error·skeleton·empty-state·article-card·category-chip(`useLinkStatus` 로딩 표시)으로 나뉘어 있다. 카테고리 CRUD와 기본 카테고리 시딩은 구현되어 있다(첫 접속 시 `seedDefaultCategories`, Server Action은 `src/app/dashboard/actions.ts`, 칩 바의 `category-add`·`category-menu`, 삭제 시 소속 뉴스는 '기타'로 이동하며 '기타'는 수정·삭제 불가). 헤더의 '뉴스 가져오기' 버튼(`import-button.tsx` → `importNews` Server Action)이 `src/lib/rss/`(sources·normalize-url·fetch-feeds, `rss-parser`)로 TechCrunch AI·The Verge AI 피드를 읽어 지난 24시간 기사 중 URL이 중복되지 않는 새 기사를 최신순으로 클릭 1회당 9건(`PAGE_SIZE`)만 `articles`에 저장한다(남은 기사는 다음 클릭에서 가져오며, 한 번에 가져온 묶음이 한 페이지가 된다). 저장 전에 `src/lib/ai/gemini.ts`(`@google/genai`, 모델은 `GEMINI_MODEL` 환경변수, 기본 `gemini-3.5-flash-lite`)가 기사를 20건씩 청크로 한 번의 호출에 번역·요약·분류한다(JSON 스키마 응답). `GEMINI_API_KEY`가 없거나 호출이 실패·한도 초과(429)면 해당 기사는 임시값(`titleKo = titleOriginal`, `summaryKo` = RSS 요약, 카테고리 '기타')으로 저장하고 `aiNote`로 사용자에게 알린다(임시값 행은 재처리하지 않는다). TechCrunch(Cloudflare)는 브라우저형 User-Agent·Accept 헤더가 있어야 응답한다. 카드의 '뉴스저장' 버튼(`article-actions.tsx` → `saveArticleToNotionAction`)이 `src/lib/notion/save-article.ts`에서 Notion REST API(`NOTION_API_TOKEN`, `NOTION_DATABASE_ID`)로 DB에 행(제목·요약·카테고리·원문 링크·발행일·저장일)을 추가하고 `notionPageId`를 기록하며, 저장된 카드는 녹색 '저장됨' 버튼으로 바뀌고, 이 버튼을 누르거나 카드를 삭제하면 노션 페이지도 휴지통으로 보낸다(`deleteNotionPage`, API에 영구 삭제가 없음)(웹 앱 서버는 Claude Code의 MCP 연결을 쓸 수 없어 REST API를 사용). 카드 삭제는 카드 오른쪽 상단의 연한 붉은 사각형 X 버튼(`DeleteArticleButton`, hover·포커스 시 구름 모양 `CloudTooltip` 풍선 '뉴스를 삭제합니다.')으로 하며 `deleteArticleAction`이 DB 행을 삭제한다. '뉴스 가져오기' 진행 중에는 헤더의 'AI NEWS' 오른쪽 3cm 위치에 로딩 스피너가 표시된다(버튼의 `data-importing` 속성을 `layout.tsx`의 `group-has-*`로 감지, 좁은 화면은 간격을 줄이고 스피너만). 뉴스 카드(`article-card.tsx`)는 상단에 카테고리 배지·출처·발행일, 그 아래 제목(3줄)·요약(3줄)·동작 순이며, IBM Plex Sans KR(`font-card`, `layout.tsx`)을 쓰고 hover 시 왼쪽 카테고리 색 막대가 길어진다. 원문 링크는 제목과 '원문보기'뿐이다(상세는 `ui.md` §4.3). 모든 화면 아래에는 공통 푸터(`src/app/footer.tsx`, 루트 `layout.tsx`)가 있다. 남은 작업은 에러 처리 점검이다.

## UI 가이드

앱 이름은 'AI NEWS'(모노스페이스 볼드, `font-mono font-bold`). 메인 화면의 대시보드 레이아웃(카테고리 바·카테고리 추가 버튼·뉴스 카드 그리드), 컴포넌트 스타일(Tailwind), 색상, 상태 화면은 `ui.md`를 따른다. 화면을 구현하거나 수정하기 전에 반드시 참고한다.

## 명령어

```bash
npm run dev     # 개발 서버 (http://localhost:3000)
npm run build   # 프로덕션 빌드
npm run start   # 프로덕션 서버 실행
npm run lint    # ESLint (eslint 9, eslint-config-next)
npm run db:generate  # 스키마 → 마이그레이션 SQL 생성 (drizzle/)
npm run db:migrate   # 마이그레이션 적용 (.env.local의 DATABASE_URL 필요)
npm run db:push      # 스키마를 DB에 직접 반영
npm run db:studio    # Drizzle Studio
```

테스트 러너는 아직 설정되어 있지 않다.

### 슬래시 명령

- `/news-workflow <브랜치이름>` (`.claude/commands/news-workflow.md`): 새 기능 개발 워크플로. main 브랜치 확인 → 새 브랜치 생성(이름이 없으면 기능을 물어보고 소문자-하이픈 이름 제안) → 개발 시작 안내와 CLAUDE.md 컨벤션 재확인 → '완료'/'done' 입력 시 변경 파일 목록·커밋 메시지 제안 후 커밋하고 main에 병합 → 작업 요약.

## Next.js 주의사항

`AGENTS.md`에 명시된 대로 이 프로젝트의 Next.js(16.4.5, React 19.3)는 기존 지식과 다른 breaking change가 있다. 코드를 작성하기 전에 `node_modules/next/dist/docs/`의 관련 가이드를 읽고 deprecation 안내를 따른다.

설정(`next.config.ts`)의 특이점:
- `cacheComponents: true`, `partialPrefetching: true` 활성화 — 캐싱/렌더링 모델이 기본 App Router와 다르므로 데이터 페칭·동적 API(`auth()` 등) 사용 시 관련 문서를 확인한다.
- Tailwind v4를 Turbopack 로더(`@tailwindcss/turbopack`)로 `*.css`에 적용한다. 스타일은 `src/app/globals.css`(`@import "tailwindcss"`, `@theme inline`)에서 관리한다.
- 경로 별칭: `@/*` → `./src/*`

## 아키텍처 (PRD 기준 목표 설계)

- **스택**: Next.js App Router + TypeScript, Clerk(인증), Neon Postgres + Drizzle ORM, Gemini API 무료 티어(번역·요약·분류, `@google/genai`), 노션 MCP 서버(저장), RSS 파서 라이브러리.
- **서버 전용 처리**: RSS 수집, Gemini 호출, 노션 저장은 모두 서버(Route Handler / Server Action)에서 수행한다. API 키·토큰은 서버 환경변수로만 두고 클라이언트에 노출하지 않는다.
- **인증**: 모든 페이지와 API는 Clerk 인증 사용자만 접근 가능. 모든 데이터는 `userId`로 분리되며 쿼리에 항상 `userId` 조건을 건다.
- **데이터 모델**
  - `categories`: id, userId, name, createdAt — unique(userId, name)
  - `articles`: id, userId, urlHash, url, source, author, titleOriginal, titleKo, summaryKo, categoryId, publishedAt, notionPageId, savedAt — unique(userId, urlHash)
- **뉴스 가져오기 파이프라인** (버튼 클릭 시에만 실행, 자동 수집 없음)
  1. 고정 소스 2곳(TechCrunch AI, The Verge AI) RSS를 읽어 최신순 정렬
  2. 원문 URL 정규화 해시(또는 RSS guid)로 기존 저장분 제외
  3. 지난 24시간 기사 중 새 기사를 최신순으로 클릭 1회당 9건(`PAGE_SIZE`)만 저장 — 남은 기사는 다음 클릭에서 가져온다. 한 번에 가져온 묶음이 한 페이지가 되고, 목록은 `savedAt` 최신순이라 가장 최근에 가져온 묶음이 1페이지다.
  4. 여러 기사를 **한 번의 Gemini 호출**로 처리하고 구조화된 JSON으로 응답받아 제목 번역·본문 요약·카테고리 분류
  5. 사용자 카테고리 중 하나로 분류하되 맞는 것이 없으면 '기타'
- **카테고리**: 기본값(모델/연구, 제품/서비스, 투자/비즈니스, 규제/윤리, 기타)은 첫 로그인 시 시딩. 사용자가 추가·수정·삭제 가능하며, 삭제 시 소속 뉴스는 '기타'로 이동한다. 카테고리 변경 시 기존 뉴스는 재분류하지 않는다.
- **노션 저장**: 노션 MCP 서버를 서버에서 호출해 환경변수로 지정한 DB 1개에 행(제목, 요약, 카테고리, 원문 링크)을 추가한다. 이미 저장된 뉴스(`notionPageId` 존재)는 재저장하지 않는다.
- **에러 처리**: RSS/Gemini/노션 호출 실패 시(무료 티어 한도 초과 429 포함) 사용자에게 오류를 보여주되 앱은 계속 동작해야 한다. 가져오기 중에는 로딩 상태를 표시한다.

## 환경변수

`CLERK_*`, `DATABASE_URL`, `GEMINI_API_KEY`, 노션 토큰, 노션 대상 DB ID (서버 전용).

## 범위 제외 (구현하지 말 것)

자동/예약 수집, 소스 추가·관리 UI, 사용자별 노션 OAuth, 의미 기반 중복 판단, 카테고리 변경 시 기존 뉴스 재분류.

## 규칙

- UI 문구와 사용자 대상 메시지는 한국어로 작성한다.
- Gemini API(모델 ID·사용법·무료 티어 한도)는 공식 문서(ai.google.dev)를 확인해 사용한다. 무료 티어는 분당·일일 요청 한도가 있으므로 호출 수를 최소화한다.
- 구현 진행 상황이 바뀌면 이 문서의 "현재 상태"와 명령어 섹션을 함께 갱신한다.
