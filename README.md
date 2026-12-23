# AI NEWS

해외 AI 뉴스를 RSS로 수집하고, Gemini API(무료 티어)가 한국어로 번역·요약·카테고리 분류해 카드 형태로 보여주는 개인용 웹 앱입니다. 마음에 드는 뉴스는 노션에 저장할 수 있습니다.

## 주요 기능

- **뉴스 가져오기**: 헤더의 버튼을 누를 때만 실행(자동 수집 없음). TechCrunch AI·The Verge AI RSS에서 지난 24시간 기사 중 새 기사를 클릭 1회당 최대 9건 저장
- **AI 번역·요약·분류**: Gemini가 여러 기사를 한 번의 호출로 제목 번역, 요약, 카테고리 분류. 호출 실패·한도 초과(429) 시 임시값으로 저장하고 안내
- **카테고리 관리**: 기본 카테고리(모델/연구, 제품/서비스, 투자/비즈니스, 규제/윤리, 기타) 제공, 추가·수정·삭제 가능(삭제 시 소속 뉴스는 '기타'로 이동)
- **카드 목록**: 최신순, 페이지당 9개, 카테고리 필터
- **노션 저장**: '뉴스저장' 버튼으로 지정한 노션 DB에 제목·요약·카테고리·원문 링크 등을 추가, 저장 취소 시 노션 페이지도 휴지통으로 이동
- **인증**: Clerk 로그인 사용자만 접근하며 모든 데이터는 `userId`로 분리

## 기술 스택

- Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4
- Clerk (인증)
- Neon Postgres + Drizzle ORM
- Gemini API (`@google/genai`)
- Notion REST API
- `rss-parser`

## 시작하기

### 1. 설치

```bash
npm install
```

### 2. 환경변수

프로젝트 루트에 `.env.local`을 만들고 아래 값을 채웁니다. 모든 키는 서버 전용입니다(`NEXT_PUBLIC_*` 제외).

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Neon Postgres
DATABASE_URL=

# Gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite   # 선택, 기본값

# Notion
NOTION_API_TOKEN=
NOTION_DATABASE_ID=
```

### 3. 데이터베이스

```bash
npm run db:push
```

### 4. 실행

```bash
npm run dev
```

http://localhost:3000 에서 확인합니다.

## 명령어

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 프로덕션 서버 실행 |
| `npm run lint` | ESLint |
| `npm run db:generate` | 스키마 → 마이그레이션 SQL 생성 |
| `npm run db:migrate` | 마이그레이션 적용 |
| `npm run db:push` | 스키마를 DB에 직접 반영 |
| `npm run db:studio` | Drizzle Studio |

## 프로젝트 구조

```
src/
├─ app/            # 페이지, 레이아웃, Server Action (dashboard/ 하위에 화면 구성)
├─ db/             # Drizzle 스키마, Neon 클라이언트, 쿼리
├─ lib/
│  ├─ rss/         # RSS 소스, URL 정규화, 피드 수집
│  ├─ ai/          # Gemini 번역·요약·분류
│  └─ notion/      # 노션 저장·삭제
└─ proxy.ts        # Clerk 미들웨어
drizzle/           # 마이그레이션
```

## 문서

- [`PRD.md`](./PRD.md): 요구사항
- [`ui.md`](./ui.md): UI 가이드
- [`CLAUDE.md`](./CLAUDE.md): 개발 가이드와 구현 현황

## 사용한 플러그인

- Frontend Design: UI 디자인 품질 향상
- commit-commands: 깃 워크플로 자동화
