"use client";

import { useEffect, useRef } from "react";

/** 매 프레임 tick(dt초)을 부른다. dt는 탭이 멈췄다 돌아와도 튀지 않게 0.05초로 자른다. */
export function useFrameLoop(tick: (dt: number) => void, active = true) {
  const tickRef = useRef(tick);
  useEffect(() => {
    tickRef.current = tick;
  });
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tickRef.current(dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/** 컴포넌트가 사라지면 자동으로 취소되는 setTimeout. */
export function useLater() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  return (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };
}

export function newSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
}

/** 모바일 진동(지원할 때만). */
export function buzz(ms: number) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(ms);
}

/**
 * 미션 끝맺음: 결과를 잠깐 보여 준 뒤 성공/실패를 한 번만 알린다.
 * 실패 뒤의 재시작은 셸이 미션을 다시 띄워서 처리한다.
 */
export function useFinish(onSuccess: () => void, onFail: () => void, reducedMotion: boolean) {
  const later = useLater();
  const done = useRef(false);
  const cb = useRef({ onSuccess, onFail });
  useEffect(() => {
    cb.current = { onSuccess, onFail };
  });
  return (kind: "success" | "fail", ms = 1200) => {
    if (done.current) return;
    done.current = true;
    later(reducedMotion ? Math.min(ms, 450) : ms, () => (kind === "success" ? cb.current.onSuccess() : cb.current.onFail()));
  };
}
