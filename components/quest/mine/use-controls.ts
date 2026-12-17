"use client";

import { useEffect, useMemo } from "react";

/** shell이 넘겨 주는 통합 입력(`lib/quest/types.ts`의 ActionSource)과 구조가 같다. 없어도 미션은 스스로 키와 버튼을 읽는다. */
export type ExternalInput = {
  subscribe: (listener: (event: { type: string; action?: string; value?: number }) => void) => () => void;
  isDown?: (action: string) => boolean;
  getTilt?: () => number;
};

export type ControlName = "left" | "right" | "up" | "down" | "act";

const KEYMAP: Record<string, ControlName> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "act",
  Enter: "act",
};

/** 미션 하나가 쓰는 입력 상태. 프레임 루프에서 읽는다(React 상태가 아니다). */
export class Controls {
  private held: Record<ControlName, Set<string>> = {
    left: new Set(),
    right: new Set(),
    up: new Set(),
    down: new Set(),
    act: new Set(),
  };
  /** 새로 눌린 횟수. consume으로 비운다. */
  edges: Record<ControlName, number> = { left: 0, right: 0, up: 0, down: 0, act: 0 };
  /** 쉬운 모드의 기울이기 유지(탭 한 번으로 구간 끝까지). */
  latch = 0;
  easy = false;
  external: ExternalInput | null = null;
  /** 기기 기울기(-1..1). 없으면 null. */
  sensor: number | null = null;
  /** 센서를 켰을 때만 기울기 값을 받는다(iOS는 버튼으로 권한을 얻은 뒤). */
  sensorEnabled = false;
  /** 방향 입력이 한 번이라도 있었는가(안내 문구 정리용). */
  touched = false;

  down(name: ControlName, source: string) {
    // 키 반복은 호출 쪽(e.repeat)에서 걸러 오므로 여기 오는 것은 모두 새 누름이다.
    this.held[name].add(source);
    this.edges[name] += 1;
    this.touched = true;
    if (this.easy && (name === "left" || name === "right")) {
      const want = name === "left" ? -1 : 1;
      this.latch = this.latch === want ? 0 : want;
    }
  }

  up(name: ControlName, source: string) {
    this.held[name].delete(source);
  }

  isDown(name: ControlName) {
    return this.held[name].size > 0 || (this.external?.isDown?.(name) ?? false);
  }

  consume(name: ControlName) {
    const n = this.edges[name];
    this.edges[name] = 0;
    return n;
  }

  configure(easy: boolean, external: ExternalInput | null) {
    this.easy = easy;
    this.external = external;
    if (!easy) this.latch = 0;
  }

  setSensor(enabled: boolean) {
    this.sensorEnabled = enabled;
    this.sensor = enabled ? 0 : null;
  }

  releaseAll() {
    for (const k of Object.keys(this.held) as ControlName[]) this.held[k].clear();
  }

  /** -1…1. 쉬운 모드는 유지 방식, 그 밖에는 누르는 동안. 센서가 있으면 센서가 우선한다. */
  tiltTarget(): number {
    const dir = (this.isDown("right") ? 1 : 0) - (this.isDown("left") ? 1 : 0);
    if (this.easy && this.latch !== 0) return this.latch;
    if (dir !== 0) return dir;
    if (this.sensor !== null && Math.abs(this.sensor) > 0.05) return Math.max(-1, Math.min(1, this.sensor));
    const ext = this.external?.getTilt?.() ?? 0;
    return Math.abs(ext) > 0.05 ? ext : 0;
  }
}

/** 키보드, 화면 버튼, 선택적 기울기 센서를 한곳으로 모은다. */
export function useControls(opts: { external?: ExternalInput | null; easy: boolean; enabled?: boolean }) {
  const ctl = useMemo(() => new Controls(), []);
  const enabled = opts.enabled ?? true;
  const easy = opts.easy;
  const external = opts.external ?? null;

  useEffect(() => {
    ctl.configure(easy, external);
  }, [ctl, easy, external]);

  useEffect(() => {
    if (!enabled) {
      ctl.releaseAll();
      return;
    }
    const keyDown = (e: KeyboardEvent) => {
      const name = KEYMAP[e.code];
      if (!name) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat) return;
      ctl.down(name, `key:${e.code}`);
    };
    const keyUp = (e: KeyboardEvent) => {
      const name = KEYMAP[e.code];
      if (!name) return;
      e.preventDefault();
      ctl.up(name, `key:${e.code}`);
    };
    const blur = () => ctl.releaseAll();
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blur);

    // 기기 기울기(선택): 데드존 ±5%, 최대 ±25도
    const onOrient = (e: DeviceOrientationEvent) => {
      if (!ctl.sensorEnabled) return;
      const g = e.gamma;
      if (g === null || g === undefined) return;
      const v = Math.max(-1, Math.min(1, g / 25));
      ctl.sensor = Math.abs(v) < 0.05 ? 0 : v;
    };
    if (typeof window !== "undefined" && "DeviceOrientationEvent" in window) {
      window.addEventListener("deviceorientation", onOrient);
    }
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      window.removeEventListener("deviceorientation", onOrient);
      ctl.releaseAll();
    };
  }, [ctl, enabled]);

  return ctl;
}

/** 화면 버튼에 붙이는 포인터 핸들러. 누르는 동안 유지, 떼거나 벗어나면 해제. */
export function pressHandlers(ctl: Controls, name: ControlName, id: string) {
  const source = `btn:${id}`;
  return {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* 일부 환경에서는 캡처를 못 한다 */
      }
      ctl.down(name, `${source}:${e.pointerId}`);
    },
    onPointerUp: (e: React.PointerEvent) => ctl.up(name, `${source}:${e.pointerId}`),
    onPointerCancel: (e: React.PointerEvent) => ctl.up(name, `${source}:${e.pointerId}`),
    onLostPointerCapture: (e: React.PointerEvent) => ctl.up(name, `${source}:${e.pointerId}`),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    // 접근성 기술이 보내는 합성 클릭(포인터 없이 발생)만 처리한다
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) {
        ctl.down(name, `${source}:click`);
        ctl.up(name, `${source}:click`);
      }
    },
  };
}
