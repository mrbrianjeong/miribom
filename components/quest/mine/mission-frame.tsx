"use client";

import type { ReactNode } from "react";
import { Hearts, Overlay, SoundToggle } from "./mission-chrome";

export type FramePhase = "intro" | "run" | "won" | "failed";

/** 헤더(제목, 하트, 진행 바, 소리), 무대(캔버스), 안내·결과 겹침, 하단 조작을 한 틀로 묶는다. */
export function MissionFrame(props: {
  title: string;
  hearts: number;
  maxHearts: number;
  progress: number;
  extra?: ReactNode;
  muted: boolean;
  onToggleMute: () => void;
  stage: ReactNode;
  hint?: string;
  banner?: string;
  phase: FramePhase;
  intro: { title: string; lines: string[]; startLabel: string };
  winLines: string[];
  failLines: string[];
  retryLabel: string;
  skipOpen: boolean;
  skipLabel: string;
  onStart: () => void;
  onRetry: () => void;
  onSkip: () => void;
  onExit: () => void;
  footer: ReactNode;
  keyHint: string;
  tone?: string;
}) {
  const p = props;
  return (
    <div className={`relative flex h-full min-h-0 w-full select-none flex-col overflow-hidden text-white ${p.tone ?? "bg-[#0b0a1f]"}`}>
      <header className="flex shrink-0 items-center gap-2 px-3 py-1.5 text-xs">
        <span className="font-bold">{p.title}</span>
        <Hearts value={p.hearts} max={p.maxHearts} />
        <div
          className="mx-1 h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-white/20"
          role="progressbar"
          aria-label="진행"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(p.progress * 100)}
        >
          <div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, p.progress * 100)}%` }} />
        </div>
        {p.extra}
        <SoundToggle muted={p.muted} onToggle={p.onToggleMute} />
      </header>
      <div className="relative min-h-0 flex-1">
        {p.stage}
        {p.phase === "run" && p.hint ? (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center" aria-live="polite">
            <span className="rounded-full border-2 border-amber-950 bg-amber-300 px-4 py-1 text-base font-extrabold text-amber-950 shadow-lg">{p.hint}</span>
          </div>
        ) : null}
        {p.banner ? (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center" aria-live="assertive">
            <span className="rounded-xl bg-black/55 px-4 py-2 text-lg font-extrabold">{p.banner}</span>
          </div>
        ) : null}
        {p.phase === "intro" ? (
          <Overlay
            title={p.intro.title}
            lines={p.intro.lines}
            actions={[{ label: p.intro.startLabel, onClick: p.onStart }, { label: "나가기", onClick: p.onExit, variant: "outline" }]}
          />
        ) : null}
        {p.phase === "won" ? <Overlay tone="win" title="해냈어요!" lines={p.winLines} actions={[]} /> : null}
        {p.phase === "failed" ? (
          <Overlay
            tone="fail"
            title="아쉬워요, 한 번 더!"
            lines={p.failLines}
            actions={[
              { label: p.retryLabel, onClick: p.onRetry },
              ...(p.skipOpen ? [{ label: p.skipLabel, onClick: p.onSkip, variant: "outline" as const }] : []),
              { label: "나가기", onClick: p.onExit, variant: "outline" as const },
            ]}
          />
        ) : null}
      </div>
      <footer className="shrink-0 px-3 pb-2 pt-1">
        <p className="mb-1 hidden text-center text-xs text-white/65 sm:block">{p.keyHint}</p>
        {p.footer}
      </footer>
    </div>
  );
}
