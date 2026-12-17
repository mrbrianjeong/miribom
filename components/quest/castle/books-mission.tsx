"use client";

import { useRef, useState } from "react";
import type { MissionProps } from "@/lib/quest/types";
import { mulberry32 } from "@/lib/game/rng";
import { isEasy } from "@/lib/quest/castle/common";
import { ELEMENT_KO, booksConfig, initBooks, moveCursor, setCursor, stepBooks, type BooksState } from "@/lib/quest/castle/books";
import { ELEMENT_COLOR, ElementShape } from "./art";
import { ClientOnly } from "./client-only";
import { Frame } from "./frame";
import { LeftRightPad } from "./pad";
import { useActions } from "./use-actions";
import { newSeed, useFrameLoop, useLater } from "./use-frame-loop";

const W = 360;
const H = 420;
const SHELF_Y = 330;
const BOOK_TOP = 30;

const shelfX = (i: number) => 36 + i * 72;

/** M02 오행 책 분류(2F 두루마리 서고): 떨어지는 두루마리를 알맞은 오행 책장으로 보낸다. */
function BooksMission({ difficulty, failures, reducedMotion, onSuccess, onFail }: MissionProps) {
  const easy = isEasy(difficulty);
  const cfg = booksConfig(failures, difficulty);
  const [seed] = useState(newSeed);
  const rng = useRef(mulberry32(seed));
  const [first] = useState(initBooks);
  const sim = useRef<BooksState>(first);
  const [view, setView] = useState<BooksState>(first);
  const ended = useRef(false);
  const later = useLater();

  const { press, release } = useActions({
    onPress: (a) => {
      if (ended.current) return;
      if (a === "left") sim.current = moveCursor(sim.current, -1);
      if (a === "right") sim.current = moveCursor(sim.current, 1);
      setView(sim.current);
    },
  });

  useFrameLoop((dt) => {
    if (ended.current) return;
    sim.current = stepBooks(sim.current, dt, rng.current, cfg);
    const s = sim.current;
    setView(s);
    if (s.status === "playing") return;
    ended.current = true;
    later(reducedMotion ? 400 : 1200, () => {
      if (s.status === "won") onSuccess();
      else {
        onFail();
        rng.current = mulberry32(newSeed());
        sim.current = initBooks();
        ended.current = false;
        setView(sim.current);
      }
    });
  });

  const lowest = view.books.reduce<(typeof view.books)[number] | null>((m, b) => (!m || b.y > m.y ? b : m), null);
  const cursorX = shelfX(view.cursor);
  const status =
    view.status === "won" ? "서고 정리 끝!" : view.status === "lost" ? "책이 흩어졌어요. 다시!" : `맞힌 책 ${view.correct}/${cfg.needCorrect} · 틀린 책 ${view.wrong}`;

  return (
    <Frame
      title="오행 책 분류"
      status={status}
      keys="←/→ 책장 고르기 · 책장을 눌러도 됩니다 · 목 화 토 금 수"
      controls={<LeftRightPad press={press} release={release} />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="떨어지는 두루마리를 오행 책장에 넣는 화면">
        <rect x="150" y={BOOK_TOP - 10} width="60" height={SHELF_Y - BOOK_TOP + 10} rx="8" className="fill-muted" />
        {view.books.map((b) => {
          const y = BOOK_TOP + b.y * (SHELF_Y - BOOK_TOP - 20);
          const k = Math.min(1, Math.max(0, (b.y - 0.15) / 0.7));
          const x = 180 + (cursorX - 180) * k * k * (3 - 2 * k);
          return (
            <g key={b.id} transform={`translate(${x} ${y})`}>
              <rect x="-20" y="-14" width="40" height="28" rx="5" style={{ fill: ELEMENT_COLOR[b.element] }} className="stroke-foreground/70" strokeWidth="1.5" />
              <g style={{ color: "oklch(0.3 0.02 50)" }} transform="translate(-9 0) scale(0.55)">
                <ElementShape element={b.element} />
              </g>
              <text x="8" y="5" textAnchor="middle" className="fill-foreground text-[14px] font-bold">
                {ELEMENT_KO[b.element]}
              </text>
            </g>
          );
        })}
        {easy && lowest ? (
          <line
            x1="180"
            y1={BOOK_TOP + lowest.y * (SHELF_Y - BOOK_TOP - 20)}
            x2={shelfX(lowest.element)}
            y2={SHELF_Y - 4}
            className="stroke-primary"
            strokeWidth="2"
            strokeDasharray="5 5"
          />
        ) : null}
        {ELEMENT_KO.map((name, i) => {
          const active = i === view.cursor;
          return (
            <g
              key={name}
              role="button"
              tabIndex={-1}
              aria-label={`${name} 책장`}
              onPointerDown={() => {
                if (ended.current) return;
                sim.current = setCursor(sim.current, i);
                setView(sim.current);
              }}
              className="cursor-pointer"
            >
              <rect
                x={shelfX(i) - 31}
                y={SHELF_Y}
                width="62"
                height="76"
                rx="8"
                className={active ? "fill-card stroke-primary" : "fill-card stroke-border"}
                strokeWidth={active ? 4 : 2}
              />
              <rect x={shelfX(i) - 31} y={SHELF_Y} width="62" height="12" rx="6" style={{ fill: ELEMENT_COLOR[i] }} />
              <g transform={`translate(${shelfX(i)} ${SHELF_Y + 34})`} style={{ color: ELEMENT_COLOR[i] }}>
                <ElementShape element={i} size={11} />
              </g>
              <text x={shelfX(i)} y={SHELF_Y + 64} textAnchor="middle" className="fill-foreground text-[16px] font-bold">
                {name}
              </text>
              {easy && lowest?.element === i ? <circle cx={shelfX(i)} cy={SHELF_Y + 38} r="30" fill="none" className="stroke-primary" strokeWidth="2" strokeDasharray="4 4" /> : null}
            </g>
          );
        })}
        <polygon points={`${cursorX - 8},${SHELF_Y - 14} ${cursorX + 8},${SHELF_Y - 14} ${cursorX},${SHELF_Y - 4}`} className="fill-primary" />
      </svg>
    </Frame>
  );
}

export default function BooksMissionRoot(props: MissionProps) {
  return (
    <ClientOnly>
      <BooksMission {...props} />
    </ClientOnly>
  );
}
