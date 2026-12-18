"use client";

import { useEffect, useRef, useState } from "react";

import { STACK_W, dropStack, initStack, stackTarget, stepStack } from "@/lib/game/stack";

import { CanvasLoop } from "./canvas-loop";
import { type Puppet, createPuppet, drawPuppet } from "./puppet";
import { Hud, Pill, ResultBanner, StartHint } from "./game-overlay";
import type { GameProps } from "./types";

const HUES = [345, 20, 45, 150, 190, 230, 270, 310];
const color = (i: number, l = 62) => `hsl(${HUES[i % HUES.length]} 75% ${l}%)`;
type Falling = { x: number; w: number; y: number; vy: number; level: number };

export function StackGame({ failedTries, onFinish, member }: GameProps) {
  const puppet = useRef<Puppet | null>(null);
  const hopAt = useRef(-9);
  const sim = useRef(initStack());
  const started = useRef(false);
  const finished = useRef(false);
  const camera = useRef(0);
  const falling = useRef<Falling[]>([]);
  const flash = useRef<{ text: string; until: number } | null>(null);
  const clock = useRef(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<"ready" | "play" | "won" | "lost">("ready");
  const target = stackTarget(failedTries);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  function place() {
    if (finished.current) return;
    if (!started.current) {
      started.current = true;
      setPhase("play");
      return;
    }
    hopAt.current = clock.current;
    const before = sim.current;
    const next = dropStack(before, failedTries);
    if (next.cut) falling.current.push({ ...next.cut, y: 0, vy: 0 });
    if (next.perfect > before.perfect) flash.current = { text: "완벽!", until: clock.current + 0.8 };
    sim.current = next;
    setScore(next.score);
    if (next.done) {
      finished.current = true;
      setPhase(next.done === "win" ? "won" : "lost");
      window.setTimeout(() => onFinish(next.done === "win"), 1100);
    }
  }

  function onFrame(dt: number, ctx: CanvasRenderingContext2D, w: number, h: number) {
    clock.current += dt;
    const t = clock.current;
    if (started.current && !finished.current) sim.current = stepStack(sim.current, dt, failedTries);
    const s = sim.current;
    const k = w / STACK_W;
    const blockH = Math.min(8, Math.max(5, 56 / Math.max(1, target + 2)) * 1.2);
    // Camera follows the top of the tower.
    const topY = (s.layers.length + 1) * blockH;
    const wantCam = Math.max(0, topY + 34 - (h / k) * 0.62);
    camera.current += (wantCam - camera.current) * Math.min(1, dt * 6);
    const toY = (level: number) => h - (level * blockH - camera.current + 38) * k;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#ffe9c7");
    bg.addColorStop(1, "#ffb8cf");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 37 + t * 3 - camera.current * 0.3) % (STACK_W + 30) + STACK_W + 30) % (STACK_W + 30) - 15;
      ctx.beginPath();
      ctx.ellipse(cx * k, (18 + i * 22) * k, 12 * k, 4 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hills and stars for depth.
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    for (let i = 0; i < 14; i += 1) {
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.2 + i));
      ctx.fillRect(((i * 41) % 100) * k, ((i * 23) % 60) * k, 1.2 * k, 1.2 * k);
    }
    ctx.globalAlpha = 1;
    const hillBase = toY(0);
    for (const [hx, hr, c] of [[20, 46, "#f5b3cb"], [75, 55, "#f0a2c0"]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(hx * k, hillBase + 6 * k, hr * k, 26 * k, 0, Math.PI, 0);
      ctx.fill();
    }

    // Ground slab, visible while the tower is low.
    const groundY = toY(0);
    if (groundY < h) {
      const g = ctx.createLinearGradient(0, groundY, 0, h);
      g.addColorStop(0, "#9bd98a");
      g.addColorStop(1, "#6bb36a");
      ctx.fillStyle = g;
      ctx.fillRect(0, groundY, w, h - groundY);
    }
    const face = (x: number, y: number, bw: number, i: number, glow = false) => {
      const grad = ctx.createLinearGradient(0, y, 0, y + blockH * k);
      grad.addColorStop(0, color(i, 68));
      grad.addColorStop(1, color(i, 52));
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, bw, blockH * k);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(x, y, bw, 1.4 * k);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(x, y + blockH * k - 1 * k, bw, 1 * k);
      ctx.fillStyle = "rgba(0,0,0,0.14)";
      ctx.fillRect(x + bw - 2.2 * k, y, 2.2 * k, blockH * k);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      for (let d = 0; d < 3; d += 1) ctx.fillRect(x + bw * (0.2 + d * 0.28), y + blockH * k * 0.4, 1.6 * k, 1.6 * k);
      if (glow) {
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, bw, blockH * k);
      }
    };
    s.layers.forEach((b, i) => face(b.x * k, toY(i + 1), b.w * k, i, i === s.layers.length - 1 && flash.current !== null && t < flash.current.until));
    if (!s.done) {
      const i = s.layers.length;
      const bob = started.current ? 0 : Math.sin(t * 4) * 2;
      face(s.cur.x * k, toY(i + 1) + bob * k, s.cur.w * k, i);
      // The member rides the moving block and hops when it drops.
      puppet.current ??= createPuppet(member);
      const sinceHop = t - hopAt.current;
      const hopping = sinceHop >= 0 && sinceHop < 0.35;
      puppet.current.update(dt, { speed: 0.35, air: hopping, accessory: hopping ? "umbrella" : "none" });
      const hop = hopping ? Math.sin((sinceHop / 0.35) * Math.PI) * 6 * k : 0;
      const cx = (s.cur.x + s.cur.w / 2) * k;
      const top = toY(i + 1) + bob * k;
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath();
      ctx.ellipse(cx, top, 6 * k, 1.1 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPuppet(ctx, puppet.current, cx, top - hop, 22 * k);
    }
    falling.current = falling.current.filter((f) => f.y < 140);
    for (const f of falling.current) {
      f.vy += 220 * dt;
      f.y += f.vy * dt;
      ctx.fillStyle = color(f.level);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(f.x * k, toY(f.level + 1) + f.y * k, f.w * k, blockH * k);
    }
    ctx.globalAlpha = 1;
    if (flash.current && t < flash.current.until) {
      ctx.fillStyle = "#c8003a";
      ctx.font = `700 ${7 * k}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(flash.current.text, w / 2, h * 0.28 - (flash.current.until - t) * 4 * k);
    }
  }

  return (
    <div
      ref={root}
      tabIndex={0}
      aria-label={`탑 쌓기. ${score}/${target}층. 화면을 누르거나 Space로 블록을 놓아요`}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (!e.repeat) place();
        }
      }}
      className="relative size-full overflow-hidden rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <CanvasLoop label="좌우로 움직이는 블록으로 쌓는 탑" onFrame={onFrame} onPointerDown={() => place()} />
      <Hud>
        <Pill className="mx-auto text-xl">
          {score} <span className="text-base font-medium text-neutral-500">/ {target}층</span>
        </Pill>
      </Hud>
      {phase === "ready" && <StartHint>눌러서 시작!</StartHint>}
      {(phase === "won" || phase === "lost") && <ResultBanner outcome={phase} />}
    </div>
  );
}
