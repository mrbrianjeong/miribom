"use client";

import { useCallback, useEffect, useRef } from "react";

export type Act = "left" | "right" | "up" | "down" | "act";

const KEYS: Record<string, Act> = {
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
  ArrowUp: "up",
  w: "up",
  W: "up",
  ArrowDown: "down",
  s: "down",
  S: "down",
  " ": "act",
  Enter: "act",
};

type Handlers = { onPress?: (a: Act) => void; onRelease?: (a: Act) => void };

/**
 * 키보드와 화면 버튼을 같은 액션으로 합친다. held는 지금 눌려 있는 액션 집합이고,
 * 한 번 눌림/뗌은 콜백으로 받는다. 화면 버튼은 press/release를 직접 부른다.
 * (공통 입력 허브가 생기면 이 훅만 바꿔 끼우면 된다.)
 */
export function useActions(handlers: Handlers = {}) {
  const held = useRef(new Set<Act>());
  const cb = useRef(handlers);
  useEffect(() => {
    cb.current = handlers;
  });

  const press = useCallback((a: Act) => {
    if (held.current.has(a)) return;
    held.current.add(a);
    cb.current.onPress?.(a);
  }, []);
  const release = useCallback((a: Act) => {
    if (!held.current.delete(a)) return;
    cb.current.onRelease?.(a);
  }, []);

  useEffect(() => {
    const skip = (e: KeyboardEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return false;
      if (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return true;
      // 포커스된 일반 버튼의 Enter/Space는 그 버튼이 처리한다(화면 조작 버튼은 data-pad로 구분).
      return t instanceof HTMLButtonElement && !t.dataset.pad && (e.key === "Enter" || e.key === " ");
    };
    const down = (e: KeyboardEvent) => {
      const a = KEYS[e.key];
      if (!a || e.ctrlKey || e.metaKey || e.altKey || skip(e)) return;
      e.preventDefault();
      if (!e.repeat) press(a);
    };
    const up = (e: KeyboardEvent) => {
      const a = KEYS[e.key];
      if (a) release(a);
    };
    const held0 = held.current;
    const clear = () => {
      [...held0].forEach((a) => release(a));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [press, release]);

  return { held, press, release };
}
