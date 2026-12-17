"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { MissionProps } from "@/lib/quest/types";

const TAPS = 8;

/** Tap-to-fill stand-in for a mission that is not built yet. Works with mouse, touch and keyboard. */
export default function PlaceholderMission({ failures, onSuccess, onFail }: MissionProps) {
  const [taps, setTaps] = useState(0);
  const need = failures >= 2 ? Math.ceil(TAPS / 2) : TAPS;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4 text-center">
      <p className="text-sm text-muted-foreground">이 미션은 준비 중이에요. 버튼을 {need}번 누르면 카드를 받아요.</p>
      <Progress value={Math.round((taps / need) * 100)} className="w-full max-w-xs" aria-label="진행도" />
      <Button
        size="lg"
        className="h-12 px-8 text-base"
        onClick={() => {
          const next = taps + 1;
          setTaps(next);
          if (next >= need) onSuccess();
        }}
      >
        누르기 ({taps}/{need})
      </Button>
      <Button variant="ghost" size="sm" onClick={onFail}>
        포기하기
      </Button>
    </div>
  );
}
