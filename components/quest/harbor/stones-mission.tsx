"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  NO_STONE_INPUT,
  ROW_COUNT,
  ST,
  STONE_ROWS,
  initStones,
  makeStoneConfig,
  restartStones,
  standingWarning,
  stepStones,
  stoneAtLanding,
  stoneKey,
  stoneX,
  effectiveKind,
  type StoneConfig,
  type StoneEvent,
  type StoneState,
} from "@/lib/quest/boat-stones";
import { Synth, vibrate } from "@/lib/quest/minecart-audio";
import { MAX_FAILURES_BEFORE_SKIP, type MissionProps } from "@/lib/quest/types";
import { PadButton, useCanvasSize } from "../mine/mission-chrome";
import { MissionFrame, type FramePhase } from "../mine/mission-frame";
import { useControls } from "../mine/use-controls";

type Fx = { splash: { x: number; y: number; life: number }[]; flash: number; shake: number; squash: number };

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, cfg: StoneConfig, s: StoneState, fx: Fx, time: number, calm: boolean) {
  const rows = 6.2;
  const pxu = Math.min(h / rows, w / 3.6);
  const baseSY = h * 0.78;
  // 화면 가운데를 줄(lane) 0으로 둔다. 세로로 한 칸이 pxu.
  const focus = Math.max(0, s.row) + (s.air > 0 ? 1 - s.air / ST.airtime : 0);
  const sx = (lane: number) => w / 2 + lane * pxu * 0.95;
  const sy = (row: number) => baseSY - (row - focus) * pxu * 1.05;

  ctx.save();
  if (!calm && fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake * 6, (Math.random() - 0.5) * fx.shake * 6);
  const water = ctx.createLinearGradient(0, 0, 0, h);
  water.addColorStop(0, "#1b6a8a");
  water.addColorStop(1, "#2b97aa");
  ctx.fillStyle = water;
  ctx.fillRect(-10, -10, w + 20, h + 20);

  // 물결
  ctx.strokeStyle = "rgba(255,255,255,0.13)";
  ctx.lineWidth = 2;
  const off = calm ? 0 : (time * 20) % 40;
  for (let y = -40 + off; y < h + 40; y += 40) {
    for (let x = 10; x < w; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x + (y % 3) * 6, y);
      ctx.quadraticCurveTo(x + 14, y - 4, x + 30, y);
      ctx.stroke();
    }
  }

  // 둑
  const bank = (row: number, label: string) => {
    const y = sy(row);
    if (y < -pxu || y > h + pxu) return;
    ctx.fillStyle = "#4a7d3c";
    ctx.fillRect(0, y - pxu * 0.35, w, h);
    ctx.fillStyle = "#e8d9a0";
    ctx.fillRect(0, y - pxu * 0.35, w, 5);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "700 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, w / 2, y + pxu * 0.05);
  };
  bank(0, "출발");
  // 건너편 둑은 위쪽 전체를 덮는다
  {
    const y = sy(ROW_COUNT + 1);
    ctx.fillStyle = "#4a7d3c";
    ctx.fillRect(0, -10, w, Math.max(0, y + pxu * 0.35 + 10));
    ctx.fillStyle = "#e8d9a0";
    ctx.fillRect(0, y + pxu * 0.35 - 4, w, 5);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "700 14px sans-serif";
    ctx.textAlign = "center";
    if (y > -pxu) ctx.fillText("도착!", w / 2, y);
  }

  // 돌
  STONE_ROWS.forEach((row, ri) => {
    const rowNo = ri + 1;
    const y = sy(rowNo);
    if (y < -pxu || y > h + pxu) return;
    row.forEach((stone, i) => {
      const sunk = (s.sunkUntil[stoneKey(rowNo, i)] ?? 0) > s.t;
      const kind = effectiveKind(stone, cfg);
      const x = sx(stoneX(stone, s.t, cfg));
      const standing = s.row === rowNo && s.idx === i;
      const warn = standing ? standingWarning(cfg, s) : 0;
      drawLog(ctx, x, y + (standing && s.invuln <= 0 ? 0 : 0), pxu * 0.42, kind, sunk, warn, time, calm, stone.kind === "drift");
    });
  });

  // 안개: 먼 줄일수록 뿌옇다(가까운 세 줄은 또렷하다)
  const fog = ctx.createLinearGradient(0, 0, 0, baseSY - pxu * 2.4);
  fog.addColorStop(0, "rgba(226,238,242,0.92)");
  fog.addColorStop(1, "rgba(226,238,242,0)");
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, w, baseSY - pxu * 2.4);

  // 겨냥 표시(다음 줄)
  if (s.air <= 0 && s.row <= ROW_COUNT) {
    const toRow = s.row + 1;
    const ax = toRow > ROW_COUNT ? sx(0) : sx(s.aim);
    const ay = sy(toRow);
    ctx.strokeStyle = "#ffe066";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sx(s.x), sy(s.row) - 6);
    ctx.lineTo(ax, ay + pxu * 0.2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffe066";
    ctx.beginPath();
    ctx.moveTo(ax, ay + pxu * 0.05);
    ctx.lineTo(ax + 10, ay - 12);
    ctx.lineTo(ax - 10, ay - 12);
    ctx.closePath();
    ctx.fill();
    // 쉬운 모드: 지금 뛰면 닿을 돌에 초록 고리
    if (cfg.easy && toRow <= ROW_COUNT) {
      const hit = stoneAtLanding(s, cfg, toRow, s.aim, s.t + ST.airtime);
      if (hit) {
        ctx.strokeStyle = hit.kind === "rotten" ? "#ff5c5c" : "#7dff8f";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(sx(hit.x), ay, pxu * 0.5, pxu * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // 물보라
  for (const sp of fx.splash) {
    ctx.strokeStyle = `rgba(255,255,255,${sp.life})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, (1.2 - sp.life) * pxu * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 인물(작은 모험가): 뛰는 동안 호를 그린다
  const arc = s.air > 0 ? Math.sin((1 - s.air / ST.airtime) * Math.PI) * pxu * 0.55 : 0;
  const py = (s.air > 0 ? sy(s.row + (1 - s.air / ST.airtime)) : sy(s.row)) - arc;
  const px = sx(s.x);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(px, py + arc + 4, pxu * 0.2 * (1 - arc / (pxu * 1.4)), pxu * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = s.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  const sq = 1 - fx.squash * 0.15;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(1 + fx.squash * 0.1, sq);
  ctx.fillStyle = "#3a5bd9"; // 몸(망토)
  ctx.beginPath();
  ctx.ellipse(0, -pxu * 0.12, pxu * 0.15, pxu * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd9b0"; // 얼굴
  ctx.beginPath();
  ctx.arc(0, -pxu * 0.38, pxu * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b3fa0"; // 뾰족 모자
  ctx.beginPath();
  ctx.moveTo(-pxu * 0.15, -pxu * 0.43);
  ctx.lineTo(0, -pxu * 0.78);
  ctx.lineTo(pxu * 0.15, -pxu * 0.43);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.restore();

  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(160,20,20,${fx.flash * (calm ? 0.18 : 0.35)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawLog(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kind: string, sunk: boolean, warn: number, time: number, calm: boolean, drift: boolean) {
  if (sunk) {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  const dip = warn * r * 0.3;
  const wob = calm ? 0 : Math.sin(time * 3 + x) * 1.5;
  ctx.save();
  ctx.translate(x, y + dip + wob);
  ctx.fillStyle = "rgba(0,40,60,0.28)";
  ctx.beginPath();
  ctx.ellipse(3, 6, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind === "rotten" ? "#5b4b3a" : kind === "sink" ? "#7a8a4a" : "#9b6a36";
  ctx.strokeStyle = "#3b2610";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.2, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 나이테
  ctx.strokeStyle = "rgba(60,35,10,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.75, r * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.35, r * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (kind === "rotten") {
    // 금과 이끼, X 표시
    ctx.strokeStyle = "#1c130b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.4);
    ctx.lineTo(-r * 0.1, 0);
    ctx.lineTo(-r * 0.4, r * 0.35);
    ctx.moveTo(r * 0.7, -r * 0.3);
    ctx.lineTo(r * 0.1, r * 0.1);
    ctx.stroke();
    ctx.fillStyle = "#ffcf2e";
    ctx.font = `800 ${r * 0.9}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("✕", 0, r * 0.3);
  } else if (kind === "sink") {
    ctx.fillStyle = `rgba(255,255,255,${0.35 + warn * 0.5})`;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-r * 0.5 + i * r * 0.5, -r * 0.1 + (i % 2) * r * 0.2, 3 + (calm ? 0 : Math.sin(time * 4 + i) * 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff";
    ctx.font = `700 ${r * 0.7}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("↓", 0, r * 0.3);
  }
  if (drift) {
    ctx.fillStyle = "#fff6d0";
    ctx.font = `800 ${r * 0.8}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("↔", 0, r * 0.28);
  }
  ctx.restore();
}

export default function StonesMission(props: MissionProps) {
  const { difficulty, failures, reducedMotion, onSuccess, onFail, onExit, input } = props;
  const [phase, setPhase] = useState<FramePhase>("intro");
  const [localFails, setLocalFails] = useState(0);
  const [muted, setMuted] = useState(false);
  const totalFails = failures + localFails;
  const cfg = useMemo(() => makeStoneConfig({ difficulty, failures: totalFails, reducedMotion }), [difficulty, totalFails, reducedMotion]);
  const [hud, setHud] = useState({ hp: cfg.maxHp, progress: 0, banner: "", hint: "" });
  const ctl = useControls({ external: input ?? null, easy: false, enabled: phase === "run" });
  const { wrapRef, canvasRef, size } = useCanvasSize();
  const synth = useRef<Synth | null>(null);
  const stateRef = useRef<StoneState>(initStones(cfg));
  const fxRef = useRef<Fx>({ splash: [], flash: 0, shake: 0, squash: 0 });
  const cfgRef = useRef(cfg);
  const doneRef = useRef({ success: false, fail: false });

  useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);
  useEffect(() => {
    synth.current = new Synth();
  }, []);
  useEffect(() => {
    synth.current?.setMuted(muted);
  }, [muted]);

  const startRun = useCallback((fromFailure: boolean) => {
    synth.current?.resume();
    const c = cfgRef.current;
    stateRef.current = fromFailure ? restartStones(c, stateRef.current) : initStones(c);
    fxRef.current = { splash: [], flash: 0, shake: 0, squash: 0 };
    doneRef.current = { success: false, fail: false };
    setHud({ hp: stateRef.current.hp, progress: stateRef.current.row / (ROW_COUNT + 1), banner: "", hint: "" });
    setPhase("run");
  }, []);

  useEffect(() => {
    if (phase !== "run") return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudAt = 0;
    let bannerUntil = 0;
    const say = (t: string, ms = 1400) => {
      bannerUntil = performance.now() + ms;
      setHud((h) => ({ ...h, banner: t }));
    };
    const react = (events: StoneEvent[], s: StoneState) => {
      const sy = synth.current;
      const fx = fxRef.current;
      for (const ev of events) {
        if (ev.type === "jump") {
          sy?.jump();
          vibrate(20);
        } else if (ev.type === "land") {
          sy?.noise(0.12, { freq: 300, type: "lowpass", gain: 0.3 });
          sy?.tone(180, 0.08, { type: "triangle", gain: 0.15 });
          fx.squash = 1;
          vibrate(25);
        } else if (ev.type === "splash") {
          sy?.splash(1.4);
          sy?.thud();
          vibrate(80);
          fx.flash = 1;
          fx.shake = 1;
          const { w, h } = size.current;
          fx.splash.push({ x: w / 2, y: h * 0.7, life: 1 });
          say(ev.reason === "rotten" ? "썩은 돌이었어요! 괜찮아요!" : ev.reason === "sunk" ? "돌이 가라앉았어요! 괜찮아요!" : "풍덩! 괜찮아요!");
        } else if (ev.type === "sink") {
          sy?.gulp();
        } else if (ev.type === "aim") {
          sy?.tone(700, 0.04, { gain: 0.06 });
        } else if (ev.type === "win") {
          sy?.fanfare();
        } else if (ev.type === "fail") {
          sy?.fail();
        }
      }
      void s;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtReal = Math.min(0.25, (now - last) / 1000);
      last = now;
      acc += dtReal;
      const c = cfgRef.current;
      let aim: -1 | 0 | 1 = 0;
      const l = ctl.consume("left");
      const r = ctl.consume("right");
      aim = r > l ? 1 : l > r ? -1 : 0;
      const jump = ctl.consume("act") + ctl.consume("up") > 0;
      ctl.consume("down");
      let s = stateRef.current;
      let steps = 0;
      let first = true;
      while (acc >= ST.dt && steps < ST.maxCatchUpSteps) {
        s = stepStones(c, s, first ? { moveAim: aim, jump } : NO_STONE_INPUT);
        first = false;
        if (s.events.length) react(s.events, s);
        acc -= ST.dt;
        steps++;
        if (s.status !== "running") break;
      }
      if (steps === ST.maxCatchUpSteps) acc = 0;
      stateRef.current = s;
      const fx = fxRef.current;
      fx.flash = Math.max(0, fx.flash - dtReal * 1.6);
      fx.shake = Math.max(0, fx.shake - dtReal * 3);
      fx.squash = Math.max(0, fx.squash - dtReal * 6);
      fx.splash.forEach((p) => (p.life -= dtReal * 1.2));
      fx.splash = fx.splash.filter((p) => p.life > 0);
      const { w, h, dpr } = size.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, w, h, c, s, fx, now / 1000, reducedMotion);
      if (now - hudAt > 90 || s.status !== "running") {
        hudAt = now;
        const warn = standingWarning(c, s);
        setHud((p) => {
          const banner = now > bannerUntil ? "" : p.banner;
          const hint = warn > 0.35 ? "돌이 가라앉아요! 뛰어요!" : "";
          const progress = Math.min(1, s.row / (ROW_COUNT + 1));
          if (p.hp === s.hp && p.banner === banner && p.hint === hint && Math.abs(p.progress - progress) < 0.01) return p;
          return { hp: s.hp, progress, banner, hint };
        });
      }
      if (s.status === "won") {
        cancelAnimationFrame(raf);
        setPhase("won");
      } else if (s.status === "failed") {
        cancelAnimationFrame(raf);
        setPhase("failed");
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, canvasRef, size, ctl, reducedMotion]);

  useEffect(() => {
    if (phase === "won" && !doneRef.current.success) {
      doneRef.current.success = true;
      const id = window.setTimeout(onSuccess, 1300);
      return () => window.clearTimeout(id);
    }
    if (phase === "failed" && !doneRef.current.fail) {
      doneRef.current.fail = true;
      onFail();
    }
  }, [phase, onSuccess, onFail]);

  return (
    <MissionFrame
      title="안개 항로"
      tone="bg-[#124c63]"
      hearts={hud.hp}
      maxHearts={cfg.maxHp}
      progress={hud.progress}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      stage={
        <div ref={wrapRef} className="absolute inset-0">
          <canvas ref={canvasRef} className="absolute inset-0 size-full" role="img" aria-label="징검다리 장면" />
        </div>
      }
      hint={hud.hint}
      banner={hud.banner}
      phase={phase}
      intro={{
        title: "안개 속 징검다리",
        lines: [
          "안개 속 통나무를 밟고 건너요. ←/→로 뛸 돌을 고르고 Space로 뛰어요",
          "↔ 움직이는 돌은 때를 보고, ↓ 가라앉는 돌은 오래 서 있지 마세요",
          "✕ 금 간 돌은 밟으면 부서져요",
          cfg.easy ? "쉬운 모드: 닿을 돌에 초록 고리가 보여요" : "물에 빠져도 바로 앞 돌에서 다시 시작해요",
        ],
        startLabel: "건너기!",
      }}
      winLines={["건너편 둑에 도착했어요!"]}
      failLines={["괜찮아요, 서 있던 줄에서 다시 시작해요", "다시 할수록 금 간 돌이 단단해져요"]}
      retryLabel="다시 건너기"
      skipOpen={totalFails + 1 >= MAX_FAILURES_BEFORE_SKIP}
      skipLabel="그냥 건너가기"
      onStart={() => startRun(false)}
      onRetry={() => {
        setLocalFails((n) => n + 1);
        window.setTimeout(() => startRun(true), 0);
      }}
      onSkip={onSuccess}
      onExit={onExit}
      keyHint="←/→ 뛸 돌 고르기 · Space 점프"
      footer={
        <div className="flex items-stretch gap-3">
          <div className="grid flex-1 grid-cols-2 gap-2">
            <PadButton ctl={ctl} name="left" id="aim-left" label="◀" sub="왼쪽 돌" className="h-16 sm:h-14" />
            <PadButton ctl={ctl} name="right" id="aim-right" label="▶" sub="오른쪽 돌" className="h-16 sm:h-14" />
          </div>
          <PadButton ctl={ctl} name="act" id="jump" label="점프" sub="Space" tone="accent" className="h-16 w-[42%] text-lg sm:h-14 sm:w-1/3" />
        </div>
      }
    />
  );
}
