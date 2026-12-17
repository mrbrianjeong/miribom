import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
// Pretendard dynamic subset: Korean glyphs load per unicode-range chunk instead of one ~2MB file.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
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
      <body className="min-h-full flex flex-col pb-14 md:pb-0">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
