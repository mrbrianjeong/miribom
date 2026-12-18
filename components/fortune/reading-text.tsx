import { HourglassIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { isPendingText } from "./pending-text";

/** One interpretation sentence. An empty slot shows a gentle note. */
export function ReadingText({ text, className }: { text: string; className?: string }) {
  if (isPendingText(text)) {
    return (
      <p className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
        <HourglassIcon aria-hidden className="size-3.5 shrink-0" />
        준비된 풀이 문장이 없어요
      </p>
    );
  }
  return <p className={cn("text-sm/relaxed", className)}>{text}</p>;
}
