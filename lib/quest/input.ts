// Input hub: turns keys, pointer, on-screen buttons and device tilt into ActionEvents.
// Pure and clock-free: the caller drives time with tick(dtMs), so it is easy to test.

import type { ActionEvent, ActionName, ActionSource } from "./types";
import { HOLD_MS } from "./types";

export type ButtonAction = Exclude<ActionName, "tilt" | "point">;

/** Mash ticks per second while "hold instead of mash" is on. */
export const MASH_HOLD_RATE = 7;
/** Tilt units per second: ramping toward a held direction / back to centre. */
export const TILT_RAMP_UP = 3;
export const TILT_RAMP_DOWN = 4;

const KEY_MAP: Record<string, ButtonAction> = {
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
  Spacebar: "act",
  Enter: "act",
};

/** Keyboard key -> action, or null. Up arrow is `up` (stairs, cursor); Space/Enter is `act`. */
export function keyToAction(key: string): ButtonAction | null {
  return KEY_MAP[key] ?? null;
}

/** Client pixels -> 0..1 inside the stage rect (clamped). */
export function toStagePoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return {
    x: rect.width > 0 ? clamp((clientX - rect.left) / rect.width) : 0,
    y: rect.height > 0 ? clamp((clientY - rect.top) / rect.height) : 0,
  };
}

/**
 * DeviceOrientation angles -> tilt -1..1. `angle` is the screen orientation angle
 * (0 portrait, 90/270 landscape). `maxDeg` is the lean that counts as full tilt.
 */
export function orientationToTilt(
  beta: number | null,
  gamma: number | null,
  angle = 0,
  maxDeg = 30,
  deadDeg = 3,
): number {
  const a = ((angle % 360) + 360) % 360;
  let deg: number | null;
  if (a === 90) deg = beta;
  else if (a === 270) deg = beta === null ? null : -beta;
  else if (a === 180) deg = gamma === null ? null : -gamma;
  else deg = gamma;
  if (deg === null || !Number.isFinite(deg)) return 0;
  const mag = Math.abs(deg);
  if (mag <= deadDeg) return 0;
  const v = Math.min(1, (mag - deadDeg) / (maxDeg - deadDeg));
  return deg < 0 ? -v : v;
}

export type InputHubOptions = {
  holdMs?: number;
  holdInsteadOfMash?: boolean;
};

export type InputHub = {
  source: ActionSource;
  /** `from` names the physical source (key, button, ...) so two sources do not cancel each other. */
  press: (action: ButtonAction, from?: string) => void;
  release: (action: ButtonAction, from?: string) => void;
  releaseAll: () => void;
  point: (x: number, y: number) => void;
  /** Device tilt, -1..1. Pass null when the sensor is off. */
  setDeviceTilt: (value: number | null) => void;
  setHoldInsteadOfMash: (on: boolean) => void;
  tick: (dtMs: number) => void;
};

export function createInputHub(options: InputHubOptions = {}): InputHub {
  const holdMs = options.holdMs ?? HOLD_MS;
  let holdInsteadOfMash = options.holdInsteadOfMash ?? false;

  const listeners = new Set<(e: ActionEvent) => void>();
  const sources = new Map<ButtonAction, Set<string>>();
  let tilt = 0;
  let deviceTilt: number | null = null;
  let actHeldMs = 0;
  let holdFired = false;
  let mashAcc = 0;

  const emit = (e: ActionEvent) => {
    for (const l of [...listeners]) l(e);
  };
  const isDown = (a: ButtonAction) => (sources.get(a)?.size ?? 0) > 0;

  const mashTick = () => {
    emit({ type: "press", action: "mash" });
    emit({ type: "release", action: "mash" });
  };

  const setTilt = (v: number) => {
    const next = Math.max(-1, Math.min(1, v));
    if (Math.abs(next - tilt) < 0.001) return;
    tilt = next;
    emit({ type: "tilt", value: tilt });
  };

  const press = (action: ButtonAction, from = "default") => {
    // "hold" and "mash" are derived from act; ignore direct presses of them.
    if (action === "hold" || action === "mash") return;
    let set = sources.get(action);
    if (!set) sources.set(action, (set = new Set()));
    const wasDown = set.size > 0;
    set.add(from);
    if (wasDown) return; // key repeat or second source
    emit({ type: "press", action });
    if (action === "act") {
      actHeldMs = 0;
      holdFired = false;
      mashAcc = 0;
      mashTick();
    }
  };

  const release = (action: ButtonAction, from = "default") => {
    const set = sources.get(action);
    if (!set || !set.delete(from) || set.size > 0) return;
    if (action === "act" && holdFired) {
      holdFired = false;
      emit({ type: "release", action: "hold" });
    }
    emit({ type: "release", action });
  };

  return {
    source: {
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      isDown: (a) => {
        if (a === "hold") return holdFired;
        if (a === "mash") return false;
        return isDown(a);
      },
      getTilt: () => tilt,
    },
    press,
    release,
    releaseAll() {
      for (const [action, set] of [...sources]) {
        for (const from of [...set]) release(action, from);
      }
    },
    point(x, y) {
      emit({ type: "point", x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) });
    },
    setDeviceTilt(value) {
      deviceTilt = value === null ? null : Math.max(-1, Math.min(1, value));
    },
    setHoldInsteadOfMash(on) {
      holdInsteadOfMash = on;
    },
    tick(dtMs) {
      const dt = Math.max(0, dtMs);
      if (isDown("act")) {
        actHeldMs += dt;
        if (!holdFired && actHeldMs >= holdMs) {
          holdFired = true;
          emit({ type: "press", action: "hold" });
        }
        if (holdInsteadOfMash) {
          mashAcc += dt;
          const interval = 1000 / MASH_HOLD_RATE;
          while (mashAcc >= interval) {
            mashAcc -= interval;
            mashTick();
          }
        }
      }
      // Tilt: buttons ramp; otherwise the sensor value; otherwise back to centre.
      const dir = (isDown("right") ? 1 : 0) - (isDown("left") ? 1 : 0);
      const sec = dt / 1000;
      if (dir !== 0) {
        const step = TILT_RAMP_UP * sec;
        setTilt(dir > 0 ? Math.min(dir, tilt + step) : Math.max(dir, tilt - step));
      } else if (deviceTilt !== null) {
        setTilt(deviceTilt);
      } else if (tilt !== 0) {
        const step = TILT_RAMP_DOWN * sec;
        setTilt(tilt > 0 ? Math.max(0, tilt - step) : Math.min(0, tilt + step));
      }
    },
  };
}
