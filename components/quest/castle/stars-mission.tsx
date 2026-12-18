"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { isEasy } from "@/lib/quest/castle/common";
import {
  MONTH_LABELS,
  STARS,
  initStars,
  labelVisible,
  nearestStar,
  pickStar,
  starHint,
  type StarsState,
} from "@/lib/quest/castle/stars";
import { StarShape } from "./art";
import { ClientOnly } from "./client-only";
import { Frame, NIGHT_STAGE } from "./frame";
import { useActions } from "./use-actions";
import { useFinish, useFrameLoop } from "./use-frame-loop";

const W = 360;
const H = 400;
const sx = (x: number) => 20 + x * (W - 40);
const sy = (y: number) => 30 + y * (H - 70);

/** M06 별자리 잇기(6F 별자리 천문대): 12개 별을 1월부터 12월까지 순서대로 잇는다. 시간 제한과 실패는 없다. */
function StarsMission({ input, difficulty, reducedMotion, onSuccess, onFail }: MissionProps) {
  const easy = isEasy(difficulty);
  const [first] = useState(initStars);
  const sim = useRef<StarsState>(first);
  const [view, setView] = useState<StarsState>(first);
  const [cursor, setCursor] = useState(0);
  const [now, setNow] = useState(0);
  const clock = useRef(0);
  const done = useRef(false);
  const finish = useFinish(onSuccess, onFail, reducedMotion);

  const pick = (i: number) => {
    if (done.current) return;
    const s = pickStar(sim.current, i, clock.current);
    sim.current = s;
    setView(s);
    if (s.status === "won") {
      done.current = true;
      finish("success", 1300);
    }
  };

  useActions(input, {
    onPress: (a) => {
      if (a === "act") pick(cursor);
      else setCursor((c) => nearestStar(c, a));
    },
  });

  useFrameLoop((dt) => {
    clock.current += dt;
    // 힌트는 초 단위로만 바뀌면 되므로 0.25초마다 갱신한다.
    if (Math.floor(clock.current * 4) !== Math.floor(now * 4)) setNow(clock.current);
  });

  const hint = starHint(view, now);
  const status =
    view.status === "won"
      ? "12월까지 이었어요!"
      : hint !== null
        ? `미나미: ${MONTH_LABELS[hint]} 별이 반짝여요`
        : `다음은 ${MONTH_LABELS[view.connected]} · ${view.connected}/12`;
  const lines = STARS.slice(0, view.connected).map((p, i) => ({ p, q: STARS[i + 1], on: i + 1 < view.connected || view.status === "won" }));

  return (
    <Frame status={status} stageClass={NIGHT_STAGE}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="group" aria-label="1월부터 12월까지 순서대로 이을 별 12개">
        <rect width={W} height={H} fill="oklch(0.22 0.04 270)" />
        {Array.from({ length: 28 }, (_, i) => (
          <circle key={i} cx={(i * 97) % W} cy={(i * 53) % H} r={i % 3 === 0 ? 1.4 : 0.8} fill="oklch(0.95 0.02 90)" opacity="0.5" />
        ))}
        {lines.map(({ p, q, on }, i) =>
          on && q ? (
            <line key={i} x1={sx(p.x)} y1={sy(p.y)} x2={sx(q.x)} y2={sy(q.y)} stroke="oklch(0.9 0.12 90)" strokeWidth="2.5" strokeLinecap="round" />
          ) : null,
        )}
        {STARS.map((p, i) => {
          const linked = i < view.connected;
          const isNext = i === view.connected && view.status === "playing";
          const wrong = view.flash === i;
          const glow = hint === i && !reducedMotion;
          return (
            <g
              key={i}
              transform={`translate(${sx(p.x)} ${sy(p.y)})`}
              role="button"
              tabIndex={-1}
              aria-label={`${MONTH_LABELS[i]} 별${linked ? ", 이미 이음" : ""}`}
              onPointerDown={() => {
                setCursor(i);
                pick(i);
              }}
              className="cursor-pointer"
            >
              <circle r="26" fill="transparent" />
              {i === cursor ? <circle r="19" fill="none" stroke="oklch(0.85 0.1 250)" strokeWidth="2" strokeDasharray="3 3" /> : null}
              {isNext && hint === i ? <circle r="22" fill="none" stroke="oklch(0.9 0.14 90)" strokeWidth="2.5" className={glow ? "animate-ping" : ""} /> : null}
              <StarShape r={linked ? 13 : 10} fill={linked ? "oklch(0.92 0.14 90)" : wrong ? "oklch(0.7 0.2 25)" : "oklch(0.85 0.04 250)"} />
              {wrong ? (
                <text y="5" textAnchor="middle" fill="oklch(0.2 0 0)" className="text-[13px] font-bold">
                  ×
                </text>
              ) : null}
              <text y={-18} textAnchor="middle" fill="oklch(0.95 0.02 90)" className="text-[11px] font-semibold" opacity={labelVisible(i, view.connected, easy) ? 1 : 0}>
                {MONTH_LABELS[i]}
              </text>
            </g>
          );
        })}
        <text x={W / 2} y={H - 10} textAnchor="middle" fill="oklch(0.85 0.03 250)" className="text-[12px]">
          {easy ? "번호가 모두 보여요" : "1~3월만 보여요 · 다음 별은 가까이 있어요"}
        </text>
      </svg>
    </Frame>
  );
}

export default function StarsMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <StarsMission {...props} />
    </ClientOnly>
  );
}
