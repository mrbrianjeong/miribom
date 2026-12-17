"use client";

import { useEffect, useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";

const DURATION_MS = 8000;

/**
 * Stand-in for missions that are not built yet. Fill the bar by pressing/mashing
 * (or holding) act before time runs out. Gets easier with failures and easy mode,
 * so the whole journey, retry and "just take it" flow can be exercised.
 */
export default function PlaceholderMission({ input, failures, difficulty, onSuccess, onFail, reducedMotion }: MissionProps) {
  const [fill, setFill] = useState(0);
  const [left, setLeft] = useState(DURATION_MS);
  const done = useRef(false);
  const easy = difficulty === "easy" ? 2 : 0;
  const perTap = 0.07 + 0.02 * Math.min(failures + easy, 6);

  useEffect(() => {
    const off = input.subscribe((e) => {
      if (done.current) return;
      if (e.type === "press" && e.action === "mash") setFill((f) => Math.min(1, f + perTap));
    });
    return off;
  }, [input, perTap]);

  useEffect(() => {
    if (done.current) return;
    if (fill >= 1) {
      done.current = true;
      onSuccess();
    }
  }, [fill, onSuccess]);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      if (done.current) return;
      const remain = DURATION_MS - (performance.now() - start);
      setLeft(Math.max(0, remain));
      if (remain <= 0) {
        done.current = true;
        onFail();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFail]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center">
      <p className="text-sm text-muted-foreground">준비 중인 미션이에요. 행동 버튼(Space/Enter)을 계속 눌러 채워 보세요.</p>
      <div className="h-4 w-full max-w-xs overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(fill * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className={reducedMotion ? "h-full bg-primary" : "h-full bg-primary transition-[width] duration-100"} style={{ width: `${fill * 100}%` }} />
      </div>
      <p className="text-xs text-muted-foreground tabular-nums">남은 시간 {Math.ceil(left / 1000)}초</p>
    </div>
  );
}
