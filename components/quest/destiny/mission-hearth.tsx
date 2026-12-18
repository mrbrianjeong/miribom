"use client";

import { useEffect, useRef, useState } from "react";

import { HEARTH_DURATION_MS, hearthBlow, hearthDecay, hearthTapGain } from "@/lib/quest/destiny-hearth";
import type { MissionProps } from "@/lib/quest/types";

/**
 * h2-hearth 벽난로 불씨(선택). 행동 버튼을 눌러 불꽃을 키운다. 두면 서서히 잦아들고,
 * 가득 채우면 태양 카드를 받는다. 실패가 쌓이거나 쉬운 모드면 한 번에 더 많이 오른다.
 */
export default function HearthMission({ input, failures, difficulty, reducedMotion, onSuccess, onFail }: MissionProps) {
  const [level, setLevel] = useState(0.12);
  const [left, setLeft] = useState(HEARTH_DURATION_MS);
  const levelRef = useRef(0.12);
  const done = useRef(false);
  const gain = hearthTapGain(failures, difficulty);

  useEffect(() => {
    return input.subscribe((e) => {
      if (done.current || e.type !== "press" || e.action !== "mash") return;
      levelRef.current = hearthBlow(levelRef.current, gain);
      setLevel(levelRef.current);
      if (levelRef.current >= 1) {
        done.current = true;
        onSuccess();
      }
    });
  }, [input, gain, onSuccess]);

  useEffect(() => {
    const start = performance.now();
    let prev = start;
    const id = window.setInterval(() => {
      if (done.current) return;
      const now = performance.now();
      levelRef.current = hearthDecay(levelRef.current, now - prev);
      prev = now;
      setLevel(levelRef.current);
      const remain = Math.max(0, HEARTH_DURATION_MS - (now - start));
      setLeft(remain);
      if (remain <= 0) {
        done.current = true;
        onFail();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [onFail]);

  const s = 0.35 + level * 0.9;
  return (
    <div className="flex h-full w-full flex-col items-center justify-end gap-3 overflow-hidden bg-linear-to-b from-[#3b2a6b] to-[#6a4a8a] p-4">
      <svg viewBox="0 0 200 150" className="min-h-0 w-full max-w-sm flex-1" role="img" aria-label={`벽난로의 불꽃, ${Math.round(level * 100)}퍼센트`}>
        <rect x="30" y="30" width="140" height="110" rx="6" fill="#7a5a4a" stroke="#4a3228" strokeWidth="2" />
        <rect x="48" y="52" width="104" height="88" rx="40" ry="30" fill="#2a1c2e" />
        <g style={{ transformOrigin: "100px 128px", transform: `scale(${s})`, transition: reducedMotion ? "none" : "transform .15s ease-out" }}>
          <path d="M100 60 C 70 92 72 126 100 128 C 128 126 130 92 100 60Z" fill="#f08a4a" />
          <path d="M100 82 C 84 104 86 124 100 126 C 114 124 116 104 100 82Z" fill="#ffd36a" />
          <path d="M100 100 C 93 112 94 123 100 124 C 106 123 107 112 100 100Z" fill="#fff6dc" />
        </g>
        <rect x="64" y="124" width="72" height="9" rx="4" fill="#8a5a3a" />
        <rect x="72" y="118" width="56" height="8" rx="4" fill="#a0683c" />
        <rect x="24" y="22" width="152" height="12" rx="3" fill="#a98a7a" stroke="#4a3228" strokeWidth="1.5" />
        {level > 0.6 && (
          <g fill="#ffe9a8">
            <circle cx="72" cy="58" r="1.6" />
            <circle cx="128" cy="52" r="1.4" />
            <circle cx="108" cy="44" r="1.2" />
          </g>
        )}
      </svg>
      <div className="w-full max-w-xs" aria-live="off">
        <div className="h-4 w-full overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label="불꽃" aria-valuenow={Math.round(level * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-[#ffd36a]" style={{ width: `${level * 100}%` }} />
        </div>
        <p className="mt-1 text-center text-xs text-white/85 tabular-nums">행동 버튼(Space/Enter)을 계속 눌러 불을 키워요 · 남은 시간 {Math.ceil(left / 1000)}초</p>
      </div>
    </div>
  );
}
