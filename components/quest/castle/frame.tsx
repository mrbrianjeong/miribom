import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type FrameProps = {
  title: string;
  /** 현재 상황을 한 줄로. 스크린 리더에도 읽힌다. */
  status: ReactNode;
  /** 조작 안내(PC). 모바일은 숨긴다. */
  keys?: string;
  controls?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** HUD 한 줄, 무대(남는 높이 전부), 조작 줄. 무스크롤 3단 구도. */
export function Frame({ title, status, keys, controls, children, className }: FrameProps) {
  return (
    <div className={cn("flex h-full min-h-0 w-full flex-col gap-2 p-2 sm:p-3", className)}>
      <div className="flex shrink-0 items-baseline justify-between gap-2">
        <h2 className="truncate text-sm font-semibold">{title}</h2>
        <p role="status" aria-live="polite" className="truncate text-xs text-muted-foreground">
          {status}
        </p>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border bg-muted/40">{children}</div>
      {controls ? <div className="flex shrink-0 items-stretch gap-2">{controls}</div> : null}
      {keys ? <p className="hidden shrink-0 text-center text-xs text-muted-foreground sm:block">{keys}</p> : null}
    </div>
  );
}
