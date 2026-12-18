"use client";

import { useRef } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PagerPage = { key: string; label: string; content: React.ReactNode; /** Give the page the frame's full height (for a page that lays out its own panels). */ fill?: boolean };

type PagerProps = {
  pages: PagerPage[];
  index: number;
  onIndexChange: (index: number) => void;
  /** Accessible name of the whole pager. */
  label: string;
  className?: string;
  /** Show the dot row between the arrows (hide it when there are many pages). */
  dots?: boolean;
};

/**
 * One page at a time inside a fixed-height frame, so a screen never scrolls the document.
 * Every page stays in the DOM (only the current one is shown). Swipe, arrows and the keyboard turn pages.
 * A page that is still taller than the frame scrolls inside its own panel as a last resort.
 */
export function Pager({ pages, index, onIndexChange, label, className, dots = true }: PagerProps) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const last = pages.length - 1;
  const go = (next: number) => onIndexChange(Math.max(0, Math.min(last, next)));

  return (
    <div
      role="group"
      aria-roledescription="페이지"
      aria-label={label}
      className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}
      onKeyDown={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("input,select,textarea,[role=tablist]")) return;
        if (e.key === "ArrowLeft") go(index - 1);
        else if (e.key === "ArrowRight") go(index + 1);
      }}
    >
      <div
        className="relative min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain"
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s || e.pointerType === "mouse") return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(index + (dx < 0 ? 1 : -1));
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        {pages.map((page, i) => (
          <div key={page.key} hidden={i !== index} aria-label={`${page.label} (${i + 1}/${pages.length})`} role="group" className={page.fill ? "h-full" : "min-h-full"}>
            {page.content}
          </div>
        ))}
      </div>
      {pages.length > 1 && (
        <div className="flex shrink-0 items-center justify-between gap-2">
          <Button variant="outline" size="sm" className="h-10 min-w-20" disabled={index === 0} onClick={() => go(index - 1)}>
            <ChevronLeftIcon data-icon="inline-start" />
            이전
          </Button>
          <div className="flex flex-col items-center gap-1" aria-live="polite">
            {dots && (
              <div className="flex gap-1.5" aria-hidden>
                {pages.map((p, i) => (
                  <span key={p.key} className={cn("size-1.5 rounded-full", i === index ? "bg-primary" : "bg-foreground/20")} />
                ))}
              </div>
            )}
            <span className="text-xs text-muted-foreground tabular-nums">
              {pages[index].label} · {index + 1}/{pages.length}
            </span>
          </div>
          <Button variant="outline" size="sm" className="h-10 min-w-20" disabled={index === last} onClick={() => go(index + 1)}>
            다음
            <ChevronRightIcon data-icon="inline-end" />
          </Button>
        </div>
      )}
    </div>
  );
}
