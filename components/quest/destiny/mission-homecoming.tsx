"use client";

import { useEffect, useRef, useState } from "react";

import { HOMECOMING_STEPS, isLastHomecomingStep } from "@/lib/quest/destiny-hearth";
import type { MissionProps } from "@/lib/quest/types";
import { cn } from "@/lib/utils";

/**
 * h1-homecoming 집으로. 문 앞에서 행동 버튼(Space/Enter/탭)으로 세 걸음을 걸어 집에 들어선다.
 * 실패가 없는 연출 미션이고, 끝나면 세계 카드를 받는다.
 */
export default function HomecomingMission({ input, reducedMotion, onSuccess }: MissionProps) {
  const [step, setStep] = useState(0);
  const stepRef = useRef(0);
  const lastAt = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    const advance = () => {
      const now = performance.now();
      if (done.current || now - lastAt.current < 280) return;
      lastAt.current = now;
      if (isLastHomecomingStep(stepRef.current)) {
        done.current = true;
        stepRef.current += 1;
        setStep(stepRef.current);
        onSuccess();
        return;
      }
      stepRef.current += 1;
      setStep(stepRef.current);
    };
    return input.subscribe((e) => {
      if ((e.type === "press" && e.action === "act") || e.type === "point") advance();
    });
  }, [input, onSuccess]);

  const open = Math.min(step, 2); // 0 닫힘, 1 열림, 2 환하게
  const t = reducedMotion ? "none" : "transform .6s ease, opacity .6s ease";
  const text = HOMECOMING_STEPS[Math.min(step, HOMECOMING_STEPS.length - 1)];

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden bg-linear-to-b from-[#6c58b8] via-[#b7a3ec] to-[#f6d9b8]">
      <svg viewBox="0 0 200 160" className="min-h-0 w-full max-w-md flex-1" role="img" aria-label="저녁 불빛이 켜진 나의 집 앞">
        {[18, 46, 150, 176, 100].map((x, i) => (
          <circle key={x} cx={x} cy={10 + (i * 11) % 30} r="1.1" fill="#fff" opacity="0.8" />
        ))}
        <path d="M0 140 Q100 128 200 140 L200 160 L0 160Z" fill="#9bd7b0" />
        <path d="M84 160 L100 120 L116 160Z" fill="#f2d98a" opacity="0.7" />
        {/* 집 */}
        <rect x="52" y="62" width="96" height="68" rx="4" fill="#f4e3c8" stroke="#b98a2c" strokeWidth="1.5" />
        <path d="M44 66 L100 24 L156 66Z" fill="#8b72d0" stroke="#4a3380" strokeWidth="1.5" />
        <rect x="66" y="78" width="22" height="20" rx="2" fill="#ffe9a8" stroke="#b98a2c" />
        <rect x="112" y="78" width="22" height="20" rx="2" fill="#ffe9a8" stroke="#b98a2c" />
        {/* 문 안쪽 불빛 */}
        <rect x="88" y="92" width="24" height="38" rx="3" fill="#ffd982" opacity={open === 0 ? 0.15 : 1} style={{ transition: reducedMotion ? "none" : "opacity .6s" }} />
        {open === 2 && <ellipse cx="100" cy="140" rx="30" ry="9" fill="#ffe9a8" opacity="0.8" />}
        {/* 문짝 */}
        <g style={{ transformOrigin: "88px 111px", transform: open === 0 ? "none" : "scaleX(0.18)", transition: t }}>
          <rect x="88" y="92" width="24" height="38" rx="3" fill="#a0683c" stroke="#5a3a1c" strokeWidth="1.2" />
          <circle cx="107" cy="112" r="1.8" fill="#e8c25f" />
        </g>
        <path d="M100 24 v-10 h8 l-3 3 l3 3 h-8" fill="#e8c25f" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/game/sprites/sheep.webp" alt="" aria-hidden className={cn("absolute bottom-24 left-[14%] size-14 object-contain", !reducedMotion && step > 0 && "animate-bounce")} />
      <div className="w-full bg-white/80 px-4 py-3 text-center backdrop-blur-sm" aria-live="polite">
        <p className="text-sm font-medium text-[#4a3380]">{step >= HOMECOMING_STEPS.length ? "집에 도착했어요!" : text.narration}</p>
        {step < HOMECOMING_STEPS.length && <p className="mt-0.5 text-xs text-muted-foreground">행동 버튼(Space/Enter)이나 화면 탭으로 &lsquo;{text.action}&rsquo;</p>}
      </div>
    </div>
  );
}
