"use client";

import { useEffect, useRef, useState } from "react";

import { BIRD_R, BIRD_X_RATIO, PIPE_W, WORLD_H, flap, flappyGap, flappyTarget, initFlappy, stepFlappy } from "@/lib/game/flappy";
import { randomRng } from "@/lib/game/rng";

import { CanvasLoop, useImages } from "./canvas-loop";
import { Hud, Pill, ResultBanner, StartHint } from "./game-overlay";
import type { GameProps } from "./types";

type Petal = { x: number; y: number; vx: number; vy: number; life: number };

export function FlappyGame({ failedTries, onFinish, member }: GameProps) {
  const images = useImages([`/game/guides/${member}-cut.webp`]);
  const sim = useRef(initFlappy());
  const started = useRef(false);
  const finished = useRef(false);
  const clock = useRef(0);
  const petals = useRef<Petal[]>([]);
  const squash = useRef(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<"ready" | "play" | "won" | "lost">("ready");
  const target = flappyTarget(failedTries);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  function doFlap() {
    if (finished.current) return;
    if (!started.current) {
      started.current = true;
      setPhase("play");
    }
    sim.current = flap(sim.current);
    squash.current = 0.18;
    for (let i = 0; i < 4; i += 1) petals.current.push({ x: 0, y: 0, vx: -10 - Math.random() * 14, vy: 6 + Math.random() * 14, life: 0.6 });
  }

  function onFrame(dt: number, ctx: CanvasRenderingContext2D, w: number, h: number) {
    const k = h / WORLD_H;
    const W = w / k;
    clock.current += dt;
    const t = clock.current;
    const gap = flappyGap(failedTries);

    if (started.current && !finished.current) {
      const next = stepFlappy(sim.current, dt, W, failedTries, randomRng);
      if (next.score !== sim.current.score) setScore(next.score);
      sim.current = next;
      if (next.done) {
        finished.current = true;
        setPhase(next.done === "win" ? "won" : "lost");
        window.setTimeout(() => onFinish(next.done === "win"), 1100);
      }
    }
    const s = sim.current;
    const birdY = started.current ? s.y : 50 + Math.sin(t * 3) * 3;
    const birdX = W * BIRD_X_RATIO;

    // Sky, sun, drifting clouds and three hill layers.
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#8fd3ff");
    sky.addColorStop(0.55, "#ffd9ec");
    sky.addColorStop(1, "#fff1f6");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sun = ctx.createRadialGradient(w * 0.78, h * 0.16, 0, w * 0.78, h * 0.16, h * 0.28);
    sun.addColorStop(0, "rgba(255,247,205,0.95)");
    sun.addColorStop(1, "rgba(255,247,205,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 4; i += 1) {
      const cx = ((((i * 47 - t * (2.5 + i)) % (W + 40)) + (W + 40)) % (W + 40)) - 20;
      const cy = (14 + (i % 3) * 13) * k;
      for (const [dx, r] of [[-5, 3.2], [0, 4.4], [5.5, 3.4]] as const) {
        ctx.beginPath();
        ctx.arc((cx + dx) * k, cy, r * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const hills = [
      { c: "#e9d5f7", base: 0.78, amp: 0.05, sp: 3, len: 0.5 },
      { c: "#f6bfd8", base: 0.84, amp: 0.05, sp: 6, len: 0.38 },
      { c: "#b7e4b0", base: 0.92, amp: 0.035, sp: 10, len: 0.3 },
    ];
    for (const hl of hills) {
      ctx.fillStyle = hl.c;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * hl.base + Math.sin((x + t * hl.sp * k) / (w * hl.len)) * h * hl.amp);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#ffb7d1";
    for (let i = 0; i < 16; i += 1) {
      const px = ((((i * 53 - t * (6 + (i % 5))) % (W + 10)) + (W + 10)) % (W + 10)) * k;
      const py = (((i * 31 + t * (9 + (i % 4))) % 110) - 5) * k;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 1.5 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.2 * k, 0.75 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Cherry-tree trunks with a blossom cap at each end of the gap.
    for (const p of s.pipes) {
      const x = p.x * k;
      const pw = PIPE_W * k;
      const top = (p.gapY - gap / 2) * k;
      const bottom = (p.gapY + gap / 2) * k;
      const bark = ctx.createLinearGradient(x, 0, x + pw, 0);
      bark.addColorStop(0, "#6e4126");
      bark.addColorStop(0.5, "#a8704a");
      bark.addColorStop(1, "#6e4126");
      ctx.fillStyle = bark;
      ctx.fillRect(x + pw * 0.12, 0, pw * 0.76, top);
      ctx.fillRect(x + pw * 0.12, bottom, pw * 0.76, h - bottom);
      ctx.strokeStyle = "rgba(60,30,15,0.35)";
      ctx.lineWidth = 1.2;
      for (let y = 6; y < h; y += 18 * k) {
        if (y < top - 4 || y > bottom + 4) {
          ctx.beginPath();
          ctx.moveTo(x + pw * 0.3, y);
          ctx.lineTo(x + pw * 0.5, y + 8);
          ctx.stroke();
        }
      }
      for (const [cy, dir] of [[top, -1], [bottom, 1]] as const) {
        const blossoms: [number, number, number, string][] = [
          [0, 0, 0.95, "#ff9fc4"],
          [-0.8, -dir * 0.1, 0.65, "#ffb7d1"],
          [0.8, -dir * 0.1, 0.65, "#ffb7d1"],
          [-0.3, dir * 0.5, 0.55, "#ffd1e3"],
          [0.45, dir * 0.55, 0.5, "#ff9fc4"],
        ];
        for (const [dx, dy, r, c] of blossoms) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x + pw / 2 + dx * pw * 0.55, cy + dy * pw * 0.55, r * pw * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Petal trail.
    petals.current = petals.current.filter((p) => (p.life -= dt) > 0);
    ctx.fillStyle = "#ff9fc4";
    for (const p of petals.current) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, p.life / 0.6);
      ctx.beginPath();
      ctx.ellipse((birdX + p.x) * k, (birdY + p.y) * k, 1.1 * k, 0.7 * k, p.x, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The chosen member flaps along, tilting with the fall.
    const img = images.current[0];
    ctx.save();
    ctx.translate(birdX * k, birdY * k);
    ctx.rotate(Math.max(-0.5, Math.min(0.9, (started.current ? s.vy : 0) / 70)));
    squash.current = Math.max(0, squash.current - dt);
    const pop = 1 + squash.current * 0.9;
    ctx.scale(pop, 2 - pop);
    ctx.shadowColor = "rgba(120,60,100,0.35)";
    ctx.shadowBlur = 12;
    const hh = BIRD_R * 3.6 * k;
    const ww = hh * (130 / 185);
    if (img) ctx.drawImage(img, -ww / 2, -hh * 0.55, ww, hh);
    else {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, 0, BIRD_R * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return (
    <div
      ref={root}
      tabIndex={0}
      aria-label={`벚꽃길 날기. 점수 ${score}/${target}. 화면을 누르거나 Space로 날갯짓해요`}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "ArrowUp" || e.key === "Enter") {
          e.preventDefault();
          if (!e.repeat) doFlap();
        }
      }}
      className="relative size-full overflow-hidden rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <CanvasLoop label="벚나무 사이를 나는 솜이" onFrame={onFrame} onPointerDown={() => doFlap()} />
      <Hud>
        <Pill className="mx-auto text-xl">
          {score} <span className="text-base font-medium text-neutral-500">/ {target}</span>
        </Pill>
      </Hud>
      {phase === "ready" && <StartHint>눌러서 날기 시작!</StartHint>}
      {(phase === "won" || phase === "lost") && <ResultBanner outcome={phase} />}
    </div>
  );
}
