"use client";

import { useCallback, useEffect, useRef } from "react";
import type { ActionSource } from "@/lib/quest/types";

export type Act = "left" | "right" | "up" | "down" | "act";
const ACTS: readonly string[] = ["left", "right", "up", "down", "act"];

type Handlers = {
  onPress?: (a: Act) => void;
  onRelease?: (a: Act) => void;
  /** 연타 한 번(누름+뗌 한 쌍). "누르고 있기" 옵션이 켜지면 길게 눌러도 이 틱이 나온다. */
  onMash?: () => void;
};

/**
 * 셸이 넘겨 주는 통합 입력(`MissionProps.input`)을 받는다. 키보드, 화면 버튼, 기울기가 모두 여기로 온다.
 * isDown/tilt는 프레임 루프 안에서 읽는다.
 */
export function useActions(input: ActionSource, handlers: Handlers = {}) {
  const cb = useRef(handlers);
  useEffect(() => {
    cb.current = handlers;
  });
  useEffect(
    () =>
      input.subscribe((e) => {
        if (e.type !== "press" && e.type !== "release") return;
        if (e.action === "mash") {
          if (e.type === "press") cb.current.onMash?.();
          return;
        }
        if (!ACTS.includes(e.action)) return;
        const a = e.action as Act;
        if (e.type === "press") cb.current.onPress?.(a);
        else cb.current.onRelease?.(a);
      }),
    [input],
  );
  const isDown = useCallback((a: Act) => input.isDown(a), [input]);
  const tilt = useCallback(() => input.getTilt(), [input]);
  return { isDown, tilt };
}
