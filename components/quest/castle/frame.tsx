import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type FrameProps = {
  /** 지금 상황 한 줄. 스크린 리더에도 읽힌다. */
  status: ReactNode;
  children: ReactNode;
  /** 무대 바탕색(그림 비율 때문에 남는 가장자리용). */
  stageClass?: string;
};

/** 셸이 제목과 조작 버튼을 맡으므로 여기서는 상황 한 줄과 무대만 둔다. */
export function Frame({ status, children, stageClass }: FrameProps) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <p role="status" aria-live="polite" className="shrink-0 truncate px-3 py-1 text-center text-xs text-muted-foreground">
        {status}
      </p>
      <div className={cn("relative min-h-0 flex-1 overflow-hidden", stageClass)}>{children}</div>
    </div>
  );
}

export const SKY_STAGE = "bg-sky-100 dark:bg-sky-950";
export const NIGHT_STAGE = "bg-[oklch(0.22_0.04_270)]";
