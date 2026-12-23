import type { Metadata } from "next";
import {
  Dancing_Script,
  Geist,
  Geist_Mono,
  IBM_Plex_Sans_KR,
} from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Suspense } from "react";
import { Footer } from "./footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 대시보드 타이틀용 필기체
const script = Dancing_Script({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "700",
});

// 뉴스 카드용 한글 글꼴. 한글 조각 파일은 화면에 쓰이는 것만 받도록 preload를 끈다.
const cardFont = IBM_Plex_Sans_KR({
  variable: "--font-plex-kr",
  weight: ["400", "500", "600"],
  preload: false,
});

export const metadata: Metadata = {
  title: "AI NEWS",
  description: "해외 AI 뉴스를 한국어로 번역·요약해 보여주는 개인용 뉴스 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} ${script.variable} ${cardFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense>
          <ClerkProvider>{children}</ClerkProvider>
        </Suspense>
        <Footer />
      </body>
    </html>
  );
}
