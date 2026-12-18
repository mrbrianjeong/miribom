"use client";

import { useEffect, useRef, useState } from "react";

import { BASKET_W, BASKET_Y, CATCH_H, catchTarget, initCatch, stepCatch, type CatchInput } from "@/lib/game/catch";
import { randomRng } from "@/lib/game/rng";

import { CanvasLoop, useImages } from "./canvas-loop";
import { Hud, Pill, ResultBanner, StartHint } from "./game-overlay";
import type { GameProps } from "./types";

const GEM_COLORS: [string, string, string][] = [
  ["#b8f5a0", "#4cc46a", "#238a46"],
  ["#ffc2a0", "#ff6b4a", "#c23a22"],
  ["#ffe9a0", "#f2b84b", "#b8801f"],
  ["#f2f2fa", "#c4c8dc", "#8a90b0"],
  ["#a8e4ff", "#4aa8f0", "#2a6cb8"],
];

const IMAGES =["gem_wood", "gem_fire", "gem_earth", "gem_metal", "gem_water"].map((n) => `/game/sprites/${n}.webp`).concat("/game/scenes/room-observatory.webp");

export function CatchGame({ failedTries, onFinish, member }: GameProps) {
  const images = useImages([...IMAGES, `/game/guides/${member}-cut.webp`]);
  const jumpQueued = useRef(false);
  const facing = useRef<1 | -1>(1);
  const sim = useRef(initCatch(60));
  const input = useRef<CatchInput>({ targetX: null, dir: 0 });
  const keys = useRef({ left: false, right: false });
  const started = useRef(false);
  const finished = useRef(false);
  const clock = useRef(0);
  const scale = useRef(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [phase, setPhase] = useState<"ready" | "play" | "won" | "lost">("ready");
  const target = catchTarget(failedTries);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  function begin() {
    if (!started.current) {
      started.current = true;
      setPhase("play");
    }
  }

  function syncDir() {
    input.current.dir = keys.current.left === keys.current.right ? 0 : keys.current.left ? -1 : 1;
  }

  function onFrame(dt: number, ctx: CanvasRenderingContext2D, w: number, h: number) {
    const k = h / CATCH_H;
    scale.current = k;
    const W = w / k;
    clock.current += dt;
    const t = clock.current;
    if (!started.current) sim.current = { ...sim.current, x: Math.min(Math.max(sim.current.x, 8.5), W - 8.5) };
    if (started.current && !finished.current) {
      const next = stepCatch(sim.current, dt, W, { ...input.current, jump: jumpQueued.current }, failedTries, randomRng);
      jumpQueued.current = false;
      if (next.score !== sim.current.score) setScore(next.score);
      if (next.lives !== sim.current.lives) setLives(next.lives);
      sim.current = next;
      if (next.done) {
        finished.current = true;
        setPhase(next.done === "win" ? "won" : "lost");
        window.setTimeout(() => onFinish(next.done === "win"), 1100);
      }
    }
    const s = sim.current;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#2d2a5e");
    bg.addColorStop(1, "#7a56b0");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const room = images.current[5];
    if (room) {
      ctx.globalAlpha = 0.18;
      const rw = (room.width / room.height) * h;
      for (let x = 0; x < w; x += rw) ctx.drawImage(room, x, 0, rw, h);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 24; i += 1) {
      const sx = (i * 53) % Math.max(1, w);
      const sy = (i * 97) % Math.max(1, h);
      ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    for (const it of s.items) {
      const x = it.x * k;
      const y = it.y * k;
      if (it.kind === "gem") {
        const size = 11 * k;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
        glow.addColorStop(0, "rgba(255,255,220,0.8)");
        glow.addColorStop(1, "rgba(255,255,220,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
        const [light, base, dark] = GEM_COLORS[it.gem % GEM_COLORS.length];
        const r = size * 0.5;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(t * 3 + it.id) * 0.3);
        // 면이 나뉜 다이아 모양 보석
        const pts: [number, number][] = [[0, -r], [r * 0.85, -r * 0.2], [0, r], [-r * 0.85, -r * 0.2]];
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fillStyle = base;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.85, -r * 0.2);
        ctx.lineTo(0, r * 0.1);
        ctx.closePath();
        ctx.fillStyle = light;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, r);
        ctx.lineTo(r * 0.85, -r * 0.2);
        ctx.lineTo(0, r * 0.1);
        ctx.closePath();
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.9)";
        ctx.lineWidth = 0.5 * k;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = "#3a3556";
        for (const [dx, dy, r] of [[-3.6, 1.2, 3.6], [0, -1.8, 4.6], [3.8, 1.2, 3.6], [0, 2.2, 4]] as const) {
          ctx.beginPath();
          ctx.arc(dx * k, dy * k, r * k, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(-1.8 * k, 0, 1 * k, 0, Math.PI * 2);
        ctx.arc(1.8 * k, 0, 1 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3a3556";
        ctx.fillRect(-2.8 * k, -1.7 * k, 2 * k, 0.6 * k);
        ctx.fillRect(0.8 * k, -1.7 * k, 2 * k, 0.6 * k);
        ctx.strokeStyle = "#ffe066";
        ctx.lineWidth = 0.7 * k;
        ctx.beginPath();
        ctx.moveTo(0.5 * k, 5 * k);
        ctx.lineTo(-0.8 * k, 7.5 * k);
        ctx.lineTo(0.8 * k, 7.5 * k);
        ctx.lineTo(-0.4 * k, 10 * k);
        ctx.stroke();
        ctx.restore();
      }
    }

    // The member runs under the gems and hops to meet them; the basket rides on the head.
    const who = images.current[6];
    const moving = input.current.dir !== 0 || (input.current.targetX !== null && Math.abs(input.current.targetX - s.x) > 1.2);
    if (input.current.dir !== 0) facing.current = input.current.dir;
    else if (input.current.targetX !== null && Math.abs(input.current.targetX - s.x) > 1.2) facing.current = input.current.targetX > s.x ? 1 : -1;
    const stepBob = moving && s.lift === 0 ? Math.abs(Math.sin(t * 16)) * 1.4 : 0;
    const feetY = (99 - s.lift - stepBob) * k;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(s.x * k, 99.4 * k, (6 / (1 + s.lift * 0.04)) * k, 1.3 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    if (who) {
      const ph = 25 * k;
      const pw = ph * (130 / 185);
      const squash = s.lift > 0 ? 1.06 : 1;
      ctx.save();
      ctx.translate(s.x * k, feetY);
      ctx.scale(facing.current * (2 - squash), squash);
      ctx.rotate(moving ? Math.sin(t * 16) * 0.05 : 0);
      ctx.drawImage(who, -pw / 2, -ph, pw, ph);
      ctx.restore();
    }

    // Woven basket.
    const bx = s.x * k;
    const by = (BASKET_Y + 3 - s.lift - stepBob) * k;
    const bw = BASKET_W * k;
    const wood = ctx.createLinearGradient(0, by - 4 * k, 0, by + 6 * k);
    wood.addColorStop(0, "#f7d27a");
    wood.addColorStop(1, "#c98a2b");
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.moveTo(bx - bw / 2, by - 3 * k);
    ctx.lineTo(bx + bw / 2, by - 3 * k);
    ctx.lineTo(bx + bw / 2 - 2.4 * k, by + 6 * k);
    ctx.lineTo(bx - bw / 2 + 2.4 * k, by + 6 * k);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120,70,10,0.5)";
    ctx.lineWidth = 0.5 * k;
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(bx + i * (bw / 7), by - 3 * k);
      ctx.lineTo(bx + i * (bw / 9), by + 6 * k);
      ctx.stroke();
    }
    for (const dy of [0.5, 2.8]) {
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, by + dy * k);
      ctx.lineTo(bx + bw / 2, by + dy * k);
      ctx.stroke();
    }
    ctx.fillStyle = "#8a5a1a";
    ctx.beginPath();
    ctx.roundRect(bx - bw / 2 - 0.8 * k, by - 4.2 * k, bw + 1.6 * k, 1.8 * k, 0.9 * k);
    ctx.fill();
    if (s.lastCatch && t - s.lastCatch.at < 0.3) {
      const a = 1 - (t - s.lastCatch.at) / 0.3;
      ctx.strokeStyle = s.lastCatch.kind === "gem" ? `rgba(255,236,140,${a})` : `rgba(255,90,90,${a})`;
      ctx.lineWidth = 1 * k;
      ctx.beginPath();
      ctx.arc(bx, by - 3 * k, bw * (0.6 + (1 - a) * 0.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return (
    <div
      ref={root}
      tabIndex={0}
      aria-label={`별 받기. 보석 ${score}/${target}, 남은 목숨 ${lives}. 끌거나 방향키로 달리고, 위쪽 키나 점프 버튼으로 뛰어 보석을 받아요`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "a") keys.current.left = true;
        else if (e.key === "ArrowRight" || e.key === "d") keys.current.right = true;
        else if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
          if (started.current && !e.repeat) jumpQueued.current = true;
        } else if (e.key === "Enter") begin();
        else return;
        e.preventDefault();
        begin();
        syncDir();
      }}
      onKeyUp={(e) => {
        if (e.key === "ArrowLeft" || e.key === "a") keys.current.left = false;
        else if (e.key === "ArrowRight" || e.key === "d") keys.current.right = false;
        syncDir();
      }}
      onBlur={() => {
        keys.current = { left: false, right: false };
        syncDir();
      }}
      className="relative size-full overflow-hidden rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <CanvasLoop
        label="떨어지는 보석을 받는 바구니"
        onFrame={onFrame}
        onPointerDown={(e, box) => {
          begin();
          input.current.targetX = (e.clientX - box.left) / scale.current;
        }}
        onPointerMove={(e, box) => {
          if (e.pointerType === "mouse" || e.buttons) input.current.targetX = (e.clientX - box.left) / scale.current;
        }}
      />
      <Hud>
        <Pill>
          보석 {score} / {target}
        </Pill>
        <Pill>{"❤".repeat(Math.max(0, lives))}</Pill>
      </Hud>
      {phase === "ready" && <StartHint>끌어서 달려 봐요</StartHint>}
      <button
        type="button"
        aria-label="점프"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          begin();
          jumpQueued.current = true;
        }}
        className="absolute right-3 bottom-3 z-10 size-14 touch-none rounded-full bg-white/85 text-xs font-bold text-village-plum shadow-lg active:scale-95"
      >
        점프
      </button>
      {(phase === "won" || phase === "lost") && <ResultBanner outcome={phase} />}
    </div>
  );
}
