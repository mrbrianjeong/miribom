"use client";

import { SparklesIcon } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

/** Cherry petals drifting down the picture. Fixed positions, so server and client agree. */
const PETALS = [
  { x: 6, d: 0, t: 11, s: 40 },
  { x: 14, d: 3, t: 13, s: -30 },
  { x: 23, d: 6, t: 10, s: 50 },
  { x: 33, d: 1, t: 12, s: -40 },
  { x: 44, d: 8, t: 14, s: 30 },
  { x: 52, d: 4, t: 11, s: -50 },
  { x: 61, d: 9, t: 13, s: 40 },
  { x: 70, d: 2, t: 12, s: -30 },
  { x: 79, d: 7, t: 10, s: 50 },
  { x: 88, d: 5, t: 14, s: -40 },
  { x: 95, d: 10, t: 12, s: 30 },
];

export function Petals() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {PETALS.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.x}%`,
            animation: `village-petal ${p.t}s linear ${p.d}s infinite`,
            ["--sway" as string]: `${p.s}px`,
          }}
          className="absolute top-0 size-2.5 rounded-[60%_0_60%_0] bg-pink-200/90 opacity-0 shadow-[0_0_4px_rgba(255,182,213,0.8)]"
        />
      ))}
    </div>
  );
}

const TWINKLES = [
  { x: 50.5, y: 56, d: 0 },
  { x: 56, y: 60, d: 0.7 },
  { x: 46, y: 62, d: 1.4 },
  { x: 53, y: 48, d: 2.1 },
  { x: 31, y: 30, d: 1 },
  { x: 62, y: 28, d: 1.8 },
];

/** Sparkles over the plaza star and the rooftops. */
export function Twinkles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {TWINKLES.map((t, i) => (
        <SparklesIcon
          key={i}
          style={{ left: `${t.x}%`, top: `${t.y}%`, animation: `village-twinkle 2.6s ease-in-out ${t.d}s infinite` }}
          className="absolute size-4 text-amber-300 drop-shadow-[0_0_4px_rgba(255,220,120,0.9)]"
        />
      ))}
    </div>
  );
}

/** A paper plane that glides across the sky now and then. */
export function PaperPlane() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[7%] h-8 overflow-hidden motion-reduce:hidden">
      <svg
        viewBox="0 0 48 32"
        style={{ animation: "village-fly 22s linear 2s infinite" }}
        className="absolute left-0 h-7 w-10 drop-shadow-[0_2px_3px_rgba(120,90,180,0.4)]"
      >
        <polygon points="2,14 46,2 20,18" fill="#ffffff" />
        <polygon points="20,18 46,2 24,30" fill="#e6dcff" />
        <polygon points="2,14 20,18 16,22" fill="#cdbdf5" />
      </svg>
    </div>
  );
}

/** Spots on the open water at the right edge, in % of the town picture. Kept clear of every pin, caption and the Somi bubble (see map-motion.test.ts). */
export const BOATS = [
  { x: 91.5, y: 34 },
  { x: 95.5, y: 49 },
  { x: 82, y: 63 },
];

function BoatSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" aria-hidden className={className}>
      <polygon points="20,2 20,16 6,16" fill="#fff5c2" />
      <polygon points="20,4 20,16 34,16" fill="#ffe27a" />
      <polygon points="3,17 37,17 30,25 10,25" fill="#ffd0e6" />
    </svg>
  );
}

/** Floating paper boats to pick up. Pure fun: nothing here touches a reading. */
export function PaperBoats() {
  const [taken, setTaken] = useState<ReadonlySet<number>>(new Set());
  const [popping, setPopping] = useState<number | null>(null);

  const take = (i: number) => {
    if (taken.has(i)) return;
    setPopping(i);
    window.setTimeout(() => {
      setTaken((prev) => new Set(prev).add(i));
      setPopping(null);
    }, 450);
  };

  return (
    <>
      {BOATS.map((b, i) =>
        taken.has(i) ? null : (
          <button
            key={i}
            type="button"
            aria-label="떠다니는 종이배 줍기"
            onClick={() => take(i)}
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            className="absolute z-[5] flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full p-2 outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <BoatSvg
              className={cn(
                "h-7 w-10 drop-shadow-[0_0_6px_rgba(255,226,122,0.95)] motion-safe:animate-[village-float_2.4s_ease-in-out_infinite]",
                popping === i && "motion-safe:animate-[village-boat-pop_0.45s_ease-out_forwards]",
              )}
            />
          </button>
        ),
      )}
      <p
        role="status"
        className="pointer-events-none absolute right-2 top-[2.5%] z-[6] rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-neutral-700 shadow"
      >
        종이배 {taken.size}/{BOATS.length}
      </p>
    </>
  );
}
