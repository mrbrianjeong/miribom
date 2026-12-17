import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { Suspense } from "react";
// Pretendard dynamic subset: Korean glyphs load per unicode-range chunk instead of one ~2MB file.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { ViewShell } from "@/components/view-shell";
import { cn } from "@/lib/utils";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "미리봄 | 2027 신년 운세",
  description: "생년월일과 태어난 시간으로 사주를 세우고 2027년 정미년 신년 운세를 근거와 함께 풀어 드려요. 재미로 보는 무료 운세.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={cn("h-full", "antialiased", geistMono.variable, "font-sans")}
    >
      <head>
        {/* Display face for the 미리BOM wordmark only. `text=` makes Google send just those glyphs (a few KB). */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&text=%EB%AF%B8%EB%A6%ACBOM&display=swap" />
      </head>
      <body className="min-h-full flex flex-col pb-14 md:pb-0">
        <Suspense>
          <ViewShell header={<SiteHeader />}>{children}</ViewShell>
        </Suspense>
      </body>
    </html>
  );
}
