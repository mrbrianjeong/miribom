"use client";

import { Heart, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pressHandlers, type ControlName, type Controls } from "./use-controls";

/** 캔버스를 부모 크기에 맞추고 CSS 픽셀 크기를 돌려준다. */
export function useCanvasSize() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useRef({ w: 300, h: 200, dpr: 1 });
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const apply = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      size.current = { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr };
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);
  return { wrapRef, canvasRef, size };
}

export function Hearts({ value, max }: { value: number; max: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`내구 ${value}/${max}`} role="img">
      {Array.from({ length: max }, (_, i) => (
        <Heart
          key={i}
          className={cn("size-4", i < value ? "fill-rose-500 text-rose-500" : "text-white/30")}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function SoundToggle({ muted, onToggle }: { muted: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={!muted}
      aria-label={muted ? "소리 켜기" : "소리 끄기"}
      className="grid size-8 place-items-center rounded-md bg-white/10 text-white hover:bg-white/20"
    >
      {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
    </button>
  );
}

export function PadButton({
  ctl,
  name,
  id,
  label,
  sub,
  className,
  tone = "dark",
}: {
  ctl: Controls;
  name: ControlName;
  id: string;
  label: string;
  sub?: string;
  className?: string;
  tone?: "dark" | "accent";
}) {
  const [down, setDown] = useState(false);
  const handlers = pressHandlers(ctl, name, id);
  return (
    <button
      type="button"
      {...handlers}
      onPointerDown={(e) => {
        setDown(true);
        handlers.onPointerDown(e);
      }}
      onPointerUp={(e) => {
        setDown(false);
        handlers.onPointerUp(e);
      }}
      onPointerCancel={(e) => {
        setDown(false);
        handlers.onPointerCancel(e);
      }}
      className={cn(
        "flex touch-none select-none flex-col items-center justify-center rounded-xl border text-base font-bold leading-tight transition-transform",
        tone === "accent"
          ? "border-amber-300/60 bg-amber-400 text-amber-950 hover:bg-amber-300"
          : "border-white/20 bg-white/10 text-white hover:bg-white/15",
        down && "scale-95 brightness-125",
        className,
      )}
    >
      <span>{label}</span>
      {sub ? <span className="text-[0.65rem] font-medium opacity-75">{sub}</span> : null}
    </button>
  );
}

export function Overlay({
  title,
  lines,
  actions,
  tone = "info",
}: {
  title: string;
  lines: string[];
  actions: { label: string; onClick: () => void; variant?: "default" | "outline"; autoFocus?: boolean }[];
  tone?: "info" | "fail" | "win";
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  return (
    <div
      className="absolute inset-0 z-10 grid place-items-center bg-black/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-label={title}
    >
      <div
        className={cn(
          "w-full max-w-sm rounded-2xl border p-4 text-center text-white shadow-xl",
          tone === "fail" ? "border-rose-400/40 bg-[#2a1020]" : tone === "win" ? "border-amber-300/50 bg-[#2a2310]" : "border-white/20 bg-[#17132e]",
        )}
      >
        <h3 className="text-lg font-bold">{title}</h3>
        <ul className="mt-2 space-y-1 text-sm text-white/80">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-2">
          {actions.map((a, i) => (
            <Button
              key={a.label}
              ref={i === 0 ? first : undefined}
              size="lg"
              variant={a.variant ?? "default"}
              onClick={a.onClick}
              className={cn(a.variant === "outline" && "border-white/30 bg-transparent text-white hover:bg-white/10")}
            >
              {a.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
