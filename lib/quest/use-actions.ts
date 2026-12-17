"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { createInputHub, keyToAction, orientationToTilt, toStagePoint, type ButtonAction, type InputHub } from "./input";
import type { ActionSource } from "./types";

export type TiltStatus = "off" | "on" | "denied" | "unsupported";

type OrientationCtor = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

export type UseActionsOptions = {
  /** Ignore all input while false (e.g. brief screen, result screen). */
  enabled: boolean;
  holdInsteadOfMash: boolean;
  /** The stage element; pointer presses inside it become `point` events. */
  stageRef?: RefObject<HTMLElement | null>;
};

function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/**
 * Wires keyboard, stage pointer and (optional) device tilt into one ActionSource.
 * On-screen buttons use `buttonProps(action)`.
 */
export function useActions({ enabled, holdInsteadOfMash, stageRef }: UseActionsOptions) {
  const [hub] = useState<InputHub>(() => createInputHub({ holdInsteadOfMash }));
  const enabledRef = useRef(enabled);
  const [tiltStatus, setTiltStatus] = useState<TiltStatus>("off");
  const orientationHandler = useRef<((e: DeviceOrientationEvent) => void) | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) hub.releaseAll();
  }, [enabled, hub]);

  useEffect(() => {
    hub.setHoldInsteadOfMash(holdInsteadOfMash);
  }, [holdInsteadOfMash, hub]);

  // Keyboard + frame clock.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!enabledRef.current || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      const action = keyToAction(e.key);
      if (!action) return;
      // Keep Space/Enter on a focused button from also clicking it.
      e.preventDefault();
      if (e.repeat) return;
      hub.press(action, `key:${e.key.toLowerCase()}`);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const action = keyToAction(e.key);
      if (action) hub.release(action, `key:${e.key.toLowerCase()}`);
    };
    const onBlur = () => hub.releaseAll();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      hub.tick(Math.min(100, now - last)); // cap so a background tab does not jump
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      cancelAnimationFrame(raf);
      hub.releaseAll();
    };
  }, [hub]);

  // Stage pointer -> point event.
  useEffect(() => {
    const el = stageRef?.current;
    if (!el) return;
    const onDown = (e: PointerEvent) => {
      if (!enabledRef.current) return;
      const p = toStagePoint(e.clientX, e.clientY, el.getBoundingClientRect());
      hub.point(p.x, p.y);
    };
    el.addEventListener("pointerdown", onDown);
    return () => el.removeEventListener("pointerdown", onDown);
  }, [hub, stageRef]);

  const disableTilt = useCallback(() => {
    if (orientationHandler.current) {
      window.removeEventListener("deviceorientation", orientationHandler.current);
      orientationHandler.current = null;
    }
    hub.setDeviceTilt(null);
    setTiltStatus("off");
  }, [hub]);

  /** Must run from a user gesture (iOS asks for permission). Buttons keep working either way. */
  const enableTilt = useCallback(async (): Promise<TiltStatus> => {
    if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") {
      setTiltStatus("unsupported");
      return "unsupported";
    }
    const ctor = DeviceOrientationEvent as unknown as OrientationCtor;
    if (typeof ctor.requestPermission === "function") {
      try {
        if ((await ctor.requestPermission()) !== "granted") {
          setTiltStatus("denied");
          return "denied";
        }
      } catch {
        setTiltStatus("denied");
        return "denied";
      }
    }
    if (orientationHandler.current) window.removeEventListener("deviceorientation", orientationHandler.current);
    const handler = (e: DeviceOrientationEvent) => {
      if (!enabledRef.current) return;
      const angle = window.screen?.orientation?.angle ?? 0;
      hub.setDeviceTilt(orientationToTilt(e.beta, e.gamma, angle));
    };
    orientationHandler.current = handler;
    window.addEventListener("deviceorientation", handler);
    setTiltStatus("on");
    return "on";
  }, [hub]);

  useEffect(() => disableTilt, [disableTilt]);

  /** Pointer handlers for an on-screen button (hold to keep pressed). */
  const buttonProps = useCallback(
    (action: ButtonAction) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (!enabledRef.current) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        hub.press(action, `btn:${action}`);
      },
      onPointerUp: () => hub.release(action, `btn:${action}`),
      onPointerCancel: () => hub.release(action, `btn:${action}`),
      onLostPointerCapture: () => hub.release(action, `btn:${action}`),
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
      style: { touchAction: "none" } as const,
    }),
    [hub],
  );

  const source: ActionSource = hub.source;
  return { source, buttonProps, tiltStatus, enableTilt, disableTilt };
}
