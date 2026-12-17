"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon, HistoryIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

import { Pager } from "../pager";
import { DeleteHistoryButton } from "./delete-history-button";
import type { FortuneHistoryItem } from "./types";

type HistoryListProps = {
  items: FortuneHistoryItem[];
  /** Link target for a saved result (a string, so a server page can pass it to this client component). */
  href: string;
  /** Show only the latest N items (the rest is behind "전체 보기"). */
  limit?: number;
  allHref?: string;
  heading?: "h1" | "h2";
  /** Show a delete button on each item. */
  canDelete?: boolean;
};

function formatDate(value: string): string {
  if (!value) return "";
  const [, month, day] = value.split("-");
  return `${Number(month)}월 ${Number(day)}일`;
}

const PAGE_SIZE = 3;

export function HistoryList({ items, href, limit, allHref, heading = "h2", canDelete = false }: HistoryListProps) {
  const visible = limit ? items.slice(0, limit) : items;
  const [page, setPage] = useState(0);
  const pages = Array.from({ length: Math.max(1, Math.ceil(visible.length / PAGE_SIZE)) }, (_, p) => visible.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE));
  const Heading = heading;

  return (
    <Card size="sm" className="min-h-0 flex-1">
      <CardHeader>
        <CardTitle>
          <Heading className="text-base font-medium">이전에 본 운세</Heading>
        </CardTitle>
        <CardDescription>
          내 운세만 저장돼요. 지인·가족 운세는 저장하지 않아서 기록에 남지 않아요. 내 정보를 다시 입력해 저장하면 이 기록이 새 정보로 바뀌어요.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col">
        {visible.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HistoryIcon />
              </EmptyMedia>
              <EmptyTitle>아직 본 운세가 없어요</EmptyTitle>
              <EmptyDescription>내 운세를 한 번 보면 여기에 저장돼서 언제든 다시 열 수 있어요.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Pager
            label="이전에 본 운세"
            index={page}
            onIndexChange={setPage}
            pages={pages.map((pageItems, p) => ({
              key: `p${p}`,
              label: "기록",
              content: (
                <ul className="flex flex-col gap-2">
            {pageItems.map((item) => (
              <li key={item.id} className="flex items-center gap-1">
                <Link
                  href={href}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-base font-semibold" lang="zh-Hant">
                    {item.ganZhi}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {item.year}년 {item.name}
                      <Badge variant="secondary">{item.zodiacAnimal}띠</Badge>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{item.headline}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.birthSummary}{item.viewedAt && ` · ${formatDate(item.viewedAt)} 저장`}
                    </span>
                  </span>
                  <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
                {canDelete && <DeleteHistoryButton />}
              </li>
            ))}
          </ul>
              ),
            }))}
          />
        )}
        {limit && allHref && items.length > limit && (
          <Link href={allHref} className="mt-3 inline-block text-xs text-muted-foreground underline underline-offset-4">
            기록 전체 보기 ({items.length})
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
