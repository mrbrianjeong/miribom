"use client";

/** Win or lose banner shared by every game. */
export function ResultBanner({ outcome }: { outcome: "won" | "lost" }) {
  return (
    <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/30">
      <span className="rounded-3xl bg-white px-8 py-4 text-2xl font-extrabold text-village-plum shadow-xl ring-4 ring-village-gold motion-safe:animate-[village-pop_0.25s_ease-out]">
        {outcome === "won" ? "성공! 🎉" : "아쉬워요!"}
      </span>
    </div>
  );
}

export function Hud({ children }: { children: React.ReactNode }) {
  return <div className="pointer-events-none absolute inset-x-0 top-3 flex items-start justify-between gap-2 px-3">{children}</div>;
}

export function Pill({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`rounded-full bg-white px-4 py-1.5 text-base font-extrabold tabular-nums text-village-plum shadow-md ring-2 ring-village-gold ${className}`}>{children}</span>;
}

export function StartHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[16%] flex justify-center">
      <span className="rounded-full bg-village-plum px-6 py-2.5 text-base font-bold text-white shadow-lg ring-2 ring-white motion-safe:animate-[village-bob_1.4s_ease-in-out_infinite]">{children}</span>
    </div>
  );
}
