# ui.md — AI NEWS UI 가이드

앱 이름은 **AI NEWS**(모노스페이스 볼드: `font-mono font-bold`). 메인 화면은 뉴스를 카드 형태로 보여주는 대시보드다. 스타일은 Tailwind CSS(v4) 유틸리티 클래스로 작성하며, 전체적으로 **깔끔하고 편안한** 인상을 목표로 한다. 기능 요구사항은 `PRD.md`를 따른다.

> 앱 이름 표기는 모든 화면과 metadata title에서 "AI NEWS"로 통일한다.

## 1. 디자인 원칙

- **여백 넉넉, 장식 최소**: 얇은 테두리와 옅은 그림자만 쓰고, 포인트 색은 인디고 하나로 제한한다.
- **읽기 우선**: 제목과 요약은 3줄까지만 보여주고 행간을 충분히 둔다.
- **한국어 UI**: 모든 문구는 한국어, 시스템 한글 폰트 기반 sans-serif.
- **반응형**: 모바일 1열 → 태블릿 2열 → 데스크톱 3열.
- **다크 모드**: `prefers-color-scheme`을 따르며 색 토큰마다 `dark:` 변형을 둔다.

## 2. 색상·타이포

| 용도 | Tailwind |
|---|---|
| 페이지 배경 | `bg-slate-50 dark:bg-slate-950` |
| 카드/헤더 배경 | `bg-white dark:bg-slate-900` |
| 테두리 | `border-slate-200 dark:border-slate-800` |
| 본문 텍스트 | `text-slate-900 dark:text-slate-100` |
| 보조 텍스트 | `text-slate-500 dark:text-slate-400` |
| 포인트(주 버튼, 선택된 칩) | `bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500` |
| 오류 | `text-red-600 dark:text-red-400` |
| 성공(저장 완료) | `text-emerald-600 dark:text-emerald-400` |

- 모서리: 카드 `rounded-xl`, 버튼 `rounded-lg`, 칩 `rounded-full`.
- 카드 타이포는 §4.3, 메타는 `text-xs`.
- 모든 상호작용 요소에 `focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2`.

## 3. 페이지 구조 (메인 대시보드 `/`)

```
┌────────────────────────────────────────────────────────────┐
│ 헤더: AI NEWS                [뉴스 가져오기] [UserButton] │
├────────────────────────────────────────────────────────────┤
│ 카테고리: [전체] [모델/연구] [제품/서비스] … [기타] [+ 카테고리 추가] │
├────────────────────────────────────────────────────────────┤
│ 상태 배너(오류/가져오기 결과)                                    │
│ ┌────────┐ ┌────────┐ ┌────────┐                           │
│ │ 뉴스 카드 │ │ 뉴스 카드 │ │ 뉴스 카드 │   (반응형 그리드)        │
│ └────────┘ └────────┘ └────────┘                           │
└────────────────────────────────────────────────────────────┘
```

- 컨테이너: `mx-auto w-full max-w-6xl px-4 sm:px-6`.
- 비로그인: 헤더 우측에 로그인/회원가입 모달 버튼(`<Show>` + `mode="modal"`), 본문은 앱 소개 한 줄과 로그인 유도만 표시.

## 4. 컴포넌트

### 4.1 헤더

- `sticky top-0 z-10 border-b bg-white/80 backdrop-blur dark:bg-slate-900/80`.
- 좌측 앱 이름 `text-lg font-bold tracking-tight`, 우측 **뉴스 가져오기** 버튼 + Clerk `UserButton`.
- 버튼: `rounded-lg bg-pink-200 px-4 py-2 text-sm font-medium text-pink-900 shadow-sm hover:bg-pink-300 disabled:opacity-60` (파스텔 핑크).
  - 진행 중: `disabled`, 스피너(`animate-spin`) + "가져오는 중…". 헤더 "AI NEWS" 오른쪽 3cm에 스피너 + "뉴스를 불러오는 중…"(좁은 화면은 간격을 줄이고 스피너만), 카드 목록은 그대로 둔다.
  - 완료: 배너로 "N건을 새로 가져왔어요" (없으면 "새로운 뉴스가 없어요").

### 4.2 카테고리 바 (뉴스 카드 목록 바로 위)

- 칩을 가로로 나열, 넘치면 가로 스크롤: `flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]`.
- 첫 칩은 항상 **전체**, 이어서 사용자 카테고리(기본: 모델/연구, 제품/서비스, 투자/비즈니스, 규제/윤리, 기타).
- 기본 칩: `rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300`.
- 선택된 칩: `border-sky-300 bg-sky-100 text-sky-800`(파스텔 블루) + `aria-pressed="true"`.
- **카테고리 추가 버튼**: 칩 목록의 **맨 끝**.
  - `rounded-full border border-dashed border-slate-300 px-3.5 py-1.5 text-sm text-slate-500 hover:border-indigo-500 hover:text-indigo-600`, 문구 "+ 카테고리 추가".
  - 클릭하면 그 자리에서 인라인 입력창으로 전환(자동 포커스). Enter로 추가, Esc/바깥 클릭으로 취소.
  - 빈 값·중복 이름은 입력창 아래 빨간 한 줄 메시지("이미 있는 카테고리예요").
- **수정·삭제**: 사용자 칩의 `⋯` 메뉴에서 "이름 수정", "삭제".
  - 삭제 확인: "삭제하면 이 카테고리의 뉴스는 '기타'로 이동해요."
  - '기타'는 삭제 불가(메뉴 비활성).

### 4.3 뉴스 카드

`<article>` 요소. 주 사용자(개발자·기술 종사자)가 빠르게 훑어 읽는 것을 기준으로 위에서부터 출처 정보 → 제목 → 요약 → 동작 순으로 둔다.

```
┌───────────────────────────────┐
│▌[카테고리] TechCrunch 2026.11.20 [×]│
│▌한국어 제목 (최대 3줄)             │
│ 한국어 요약 (최대 3줄) …           │
│ ───────────────────────────── │
│ 원문보기 ↗               [뉴스저장] │
└───────────────────────────────┘
```

- 글꼴: 카드에만 IBM Plex Sans KR(`font-card`), 제목·요약은 `[word-break:keep-all]`.
- 컨테이너: `rounded-xl border p-5 pl-6`, 배경·테두리 색은 §2.
- 왼쪽 가장자리에 카테고리 색 막대(`categoryColor().dot`). hover·포커스 때 아래로 길어진다.
- hover: 카드가 2px 올라가고 테두리·그림자가 진해지며 제목에 올리면 제목이 인디고·밑줄이 된다. `motion-reduce`에서는 움직이지 않는다.
- 원문 링크(새 탭)는 제목과 원문보기뿐이다. 요약은 드래그해 복사할 수 있어야 하므로 카드 전체를 링크로 덮지 않는다.
- 카테고리 배지 `rounded-md text-xs font-semibold`, 출처 `font-medium text-slate-700`, 발행일 `YYYY.MM.DD` `text-slate-500`.
- 제목 `text-lg font-semibold line-clamp-3`, 요약 `text-sm leading-7 line-clamp-3 text-slate-600 dark:text-slate-300`.
- 원문보기: `<a target="_blank" rel="noopener noreferrer">`.
- 저장하기 버튼(노션): 기본 `rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100`.
  - 저장 중: 스피너 + 비활성.
  - 저장 완료(`notionPageId` 존재): "✓ 저장됨" `text-emerald-600`, 비활성.
  - 실패: 카드 하단에 `text-xs text-red-600` 한 줄 오류, 재시도 가능.

### 4.4 카드 그리드

- `grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5`, 발행일 최신순.

### 4.5 상태 화면

| 상태 | 표현 |
|---|---|
| 로딩 | 카드 모양 스켈레톤 6개 `animate-pulse` (`rounded-2xl bg-slate-200 dark:bg-slate-800`) |
| 뉴스 없음 | 중앙 정렬 "아직 가져온 뉴스가 없어요" + "뉴스 가져오기" 버튼 |
| 빈 카테고리 | "이 카테고리에는 뉴스가 없어요" (`text-sm text-slate-500`) |
| 오류 | 상단 배너 `rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300`, 닫기 버튼 포함. 나머지 화면은 계속 사용 가능 |
| 안내 | 같은 배너, 색만 indigo 계열 |

### 4.6 푸터

- 모든 화면 아래쪽에 공통으로 둔다(`src/app/footer.tsx`, 루트 레이아웃).
- `mt-auto border-t`, 배경·테두리는 §2의 헤더 색, 가운데 정렬 `text-xs` 보조 텍스트.
- 문구: "Copyright 2026 AI 뉴스 수집기. Powered by Claude."

## 5. 접근성

- 칩 그룹 `role="group"` + `aria-label="카테고리"`, 선택은 `aria-pressed`.
- 로딩·안내 배너 `role="status"`, 오류 배너 `role="alert"`.
- 아이콘만 있는 버튼에는 `aria-label`.
- 텍스트 대비는 WCAG AA 이상(보조 텍스트는 slate-500 이상).

## 6. 구현 메모

- Tailwind 기본 팔레트 클래스를 직접 쓰고, 별도 토큰이 필요하면 `src/app/globals.css`의 `@theme inline`에 추가한다. (`body`의 `font-family: Arial`은 구현 시 `font-sans` 기반으로 교체)
- 필터링·카테고리 추가 등 상호작용은 `"use client"` 컴포넌트로 분리하고, 데이터 조회는 서버 컴포넌트에서 `auth()`의 `userId`로 수행한다.
