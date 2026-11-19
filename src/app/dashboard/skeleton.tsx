const bar = "rounded bg-slate-200 dark:bg-slate-800";

// 실제 카드와 같은 구조·여백으로 만들어 데이터가 도착해도 레이아웃이 튀지 않게 한다.
function CardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className={`h-3 w-16 ${bar}`} />
      </div>
      <div className="space-y-2 py-0.5">
        <div className={`h-4 w-full ${bar}`} />
        <div className={`h-4 w-2/3 ${bar}`} />
      </div>
      <div className="space-y-2.5 py-1">
        <div className={`h-3.5 w-full ${bar}`} />
        <div className={`h-3.5 w-full ${bar}`} />
        <div className={`h-3.5 w-4/5 ${bar}`} />
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
        <div className={`h-3 w-20 ${bar}`} />
        <div className={`h-4 w-16 ${bar}`} />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="뉴스를 불러오는 중" className="animate-pulse">
      <div className="mb-6 flex gap-2 overflow-hidden">
        {[16, 24, 24, 28, 24, 16].map((w, i) => (
          <div
            key={i}
            className="h-10 shrink-0 rounded-full bg-slate-200 sm:h-9 dark:bg-slate-800"
            style={{ width: `${w * 4}px` }}
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
