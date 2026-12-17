"use client";

import { useEffect, useRef } from "react";

export type FrameFn = (dt: number, ctx: CanvasRenderingContext2D, width: number, height: number) => void;

/** Loads images once and returns them by index (undefined until loaded). */
export function useImages(srcs: readonly string[]): React.RefObject<(HTMLImageElement | undefined)[]> {
  const list = useRef<(HTMLImageElement | undefined)[]>([]);
  useEffect(() => {
    srcs.forEach((src, i) => {
      const img = new Image();
      img.onload = () => {
        list.current[i] = img;
      };
      img.src = src;
    });
    // `srcs` is a module-level constant at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return list;
}

type CanvasLoopProps = {
  onFrame: FrameFn;
  label: string;
  onPointerDown?: (e: React.PointerEvent<HTMLCanvasElement>, box: DOMRect) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLCanvasElement>, box: DOMRect) => void;
};

/**
 * A canvas that fills its parent at any size, redraws every frame and calls `onFrame(dt, ctx, w, h)`
 * in CSS pixels. Each game picks its own world scale from the size it gets, so one game fits a phone or a wide window.
 */
export function CanvasLoop({ onFrame, label, onPointerDown, onPointerMove }: CanvasLoopProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(onFrame);
  useEffect(() => {
    frame.current = onFrame;
  });

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let raf = 0;
    let last = performance.now();
    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const r = c.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frame.current(dt, ctx, w, h);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label}
      className="absolute inset-0 size-full touch-none select-none"
      onPointerDown={(e) => onPointerDown?.(e, e.currentTarget.getBoundingClientRect())}
      onPointerMove={(e) => onPointerMove?.(e, e.currentTarget.getBoundingClientRect())}
    />
  );
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
