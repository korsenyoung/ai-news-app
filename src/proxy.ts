import { clerkMiddleware } from "@clerk/nextjs/server";

// 라우트 보호는 각 페이지/핸들러에서 auth.protect() 또는 auth()로 처리한다.
export default clerkMiddleware();

export const config = {
  matcher: [
    // Next.js 내부 파일과 정적 파일은 건너뜀
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API 라우트는 항상 실행
    "/(api|trpc)(.*)",
  ],
};
