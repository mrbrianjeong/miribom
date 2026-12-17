"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BL,
  CHECKPOINTS,
  GAPS,
  GUSTS,
  NARROWS,
  NO_BALANCE_INPUT,
  gustAt,
  initBalance,
  makeBalanceConfig,
  nextWarning,
  restartBalance,
  stepBalance,
  type BalanceConfig,
  type BalanceEvent,
  type BalanceState,
} from "@/lib/quest/boat-balance";
import { Synth, vibrate } from "@/lib/quest/minecart-audio";
import { MAX_FAILURES_BEFORE_SKIP, type MissionProps } from "@/lib/quest/types";
import { PadButton, useCanvasSize } from "../mine/mission-chrome";
import { MissionFrame, type FramePhase } from "../mine/mission-frame";
import { useControls } from "../mine/use-controls";
import type { BoatExtra } from "./boat-mission";

type Fx = { flash: number; shake: number; dust: { x: number; y: number; life: number }[] };

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, cfg: BalanceConfig, s: BalanceState, fx: Fx, time: number, calm: boolean) {
  const pxu = Math.min(w / 9, h / 4.2);
  const charX = w * 0.32;
  const beamY = h * 0.6;
  const sx = (p: number) => charX + (p - s.p) * pxu;
  const wind = gustAt(s.p, cfg.gustScale);

  ctx.save();
  if (!calm && fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake * 7, (Math.random() - 0.5) * fx.shake * 7);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#2d2a6e");
  sky.addColorStop(0.55, "#d98a6c");
  sky.addColorStop(1, "#2b1a33");
  ctx.fillStyle = sky;
  ctx.fillRect(-10, -10, w + 20, h + 20);

  // 먼 산(시차)
  const par = calm ? 0 : 1;
  ctx.fillStyle = "#3b2f63";
  ctx.beginPath();
  ctx.moveTo(-10, h * 0.62);
  for (let x = -10; x <= w + 10; x += 20) {
    const wx = x + s.p * pxu * 0.12 * par;
    ctx.lineTo(x, h * 0.5 - Math.abs(Math.sin(wx * 0.012)) * h * 0.18 - Math.sin(wx * 0.031) * 10);
  }
  ctx.lineTo(w + 10, h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#241b45";
  ctx.beginPath();
  ctx.moveTo(-10, h * 0.7);
  for (let x = -10; x <= w + 10; x += 20) {
    const wx = x + s.p * pxu * 0.3 * par;
    ctx.lineTo(x, h * 0.58 - Math.abs(Math.sin(wx * 0.02 + 1)) * h * 0.14);
  }
  ctx.lineTo(w + 10, h * 0.7);
  ctx.closePath();
  ctx.fill();

  // 골짜기 안개
  const mist = ctx.createLinearGradient(0, beamY + 20, 0, h);
  mist.addColorStop(0, "rgba(230,200,230,0.1)");
  mist.addColorStop(1, "rgba(25,12,40,0.95)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, beamY + 20, w, h);

  // 다리: 판자들
  const planks = 0.5;
  const from = Math.floor((s.p - charX / pxu - 1) / planks) * planks;
  for (let p = from; p < s.p + (w - charX) / pxu + 1; p += planks) {
    if (p < 0 || p > BL.length) continue;
    const gap = GAPS.find((g) => p + planks / 2 >= g.at && p + planks / 2 < g.at + g.len);
    if (gap) continue;
    const narrow = NARROWS.some((n) => p >= n.at && p < n.at + n.len);
    const th = narrow ? pxu * 0.1 : pxu * 0.16;
    ctx.fillStyle = narrow ? "#9a6a3a" : "#b27c43";
    ctx.strokeStyle = "#3a2410";
    ctx.lineWidth = 2;
    ctx.fillRect(sx(p), beamY, planks * pxu - 2, th);
    ctx.strokeRect(sx(p), beamY, planks * pxu - 2, th);
  }
  // 빈 판자 표시(노란 줄)
  for (const g of GAPS) {
    if (sx(g.at) > -pxu && sx(g.at) < w + pxu) {
      ctx.fillStyle = "rgba(255,207,46,0.9)";
      ctx.fillRect(sx(g.at) - 3, beamY - pxu * 0.18, 6, pxu * 0.18);
      ctx.fillRect(sx(g.at + g.len) - 3, beamY - pxu * 0.18, 6, pxu * 0.18);
    }
  }
  // 체크포인트 깃발
  CHECKPOINTS.slice(1).forEach((cp, i) => {
    const x = sx(cp);
    if (x < -40 || x > w + 40) return;
    ctx.strokeStyle = "#eee";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, beamY);
    ctx.lineTo(x, beamY - pxu * 0.9);
    ctx.stroke();
    ctx.fillStyle = s.checkpoint > i ? "#7dff8f" : "#ffd36b";
    ctx.beginPath();
    ctx.moveTo(x, beamY - pxu * 0.9);
    ctx.lineTo(x + pxu * 0.4, beamY - pxu * 0.75);
    ctx.lineTo(x, beamY - pxu * 0.6);
    ctx.closePath();
    ctx.fill();
  });
  // 끝: 건너편 절벽 문
  if (sx(BL.length) < w + 100) {
    ctx.fillStyle = "#4a3a63";
    ctx.fillRect(sx(BL.length), beamY - pxu * 1.6, w, h);
    ctx.fillStyle = "#fff1a8";
    ctx.beginPath();
    ctx.arc(sx(BL.length) + pxu * 0.8, beamY - pxu * 0.7, pxu * 0.45, Math.PI, 0);
    ctx.fill();
  }

  // 바람 줄
  const strength = Math.abs(wind) / 3.6;
  if (!calm && strength > 0.02) {
    ctx.strokeStyle = `rgba(255,255,255,${0.15 + strength * 0.5})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const y = h * (0.15 + 0.55 * hash(i * 4.1));
      const len = 40 + 80 * hash(i * 2.2);
      const dir = Math.sign(wind);
      const x = (((hash(i) * w - dir * time * (260 + strength * 400) * (0.6 + hash(i * 3))) % (w + 200)) + w + 200) % (w + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * len, y);
      ctx.stroke();
    }
  }

  // 인물: 균형 막대를 들고 있다. 기울기만큼 몸이 기운다.
  const lean = s.lean * 0.6;
  const jumpH = s.air > 0 ? Math.sin((1 - s.air / BL.airtime) * Math.PI) * pxu * 0.8 : 0;
  ctx.save();
  ctx.translate(charX, beamY - jumpH);
  ctx.rotate(lean);
  const blink = s.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "#3a5bd9";
  ctx.beginPath();
  ctx.ellipse(0, -pxu * 0.42, pxu * 0.17, pxu * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd9b0";
  ctx.beginPath();
  ctx.arc(0, -pxu * 0.85, pxu * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b3fa0";
  ctx.beginPath();
  ctx.moveTo(-pxu * 0.18, -pxu * 0.92);
  ctx.lineTo(0, -pxu * 1.35);
  ctx.lineTo(pxu * 0.18, -pxu * 0.92);
  ctx.closePath();
  ctx.fill();
  // 팔과 막대
  ctx.strokeStyle = "#caa066";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-pxu * 0.9, -pxu * 0.55 + s.tilt * pxu * 0.25);
  ctx.lineTo(pxu * 0.9, -pxu * 0.55 - s.tilt * pxu * 0.25);
  ctx.stroke();
  // 다리
  ctx.strokeStyle = "#2a2147";
  ctx.lineWidth = 5;
  const step = calm || s.air > 0 ? 0 : Math.sin(s.p * 9) * pxu * 0.08;
  ctx.beginPath();
  ctx.moveTo(-pxu * 0.06, -pxu * 0.15);
  ctx.lineTo(-pxu * 0.06 + step, 0);
  ctx.moveTo(pxu * 0.06, -pxu * 0.15);
  ctx.lineTo(pxu * 0.06 - step, 0);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.restore();

  // 균형 계기(항상 보인다: 색에만 의존하지 않고 눈금과 글자)
  const gw = Math.min(w * 0.7, 280);
  const gx = w / 2 - gw / 2;
  const gy = h - 26;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(gx, gy, gw, 12);
  ctx.fillStyle = "rgba(255,92,92,0.55)";
  ctx.fillRect(gx, gy, gw * 0.15, 12);
  ctx.fillRect(gx + gw * 0.85, gy, gw * 0.15, 12);
  ctx.fillStyle = "#fff";
  ctx.fillRect(gx + gw / 2 - 1, gy - 3, 2, 18);
  const mx = gx + gw / 2 + (s.lean / BL.limit) * (gw / 2);
  ctx.fillStyle = Math.abs(s.lean) > 0.7 ? "#ff5c5c" : "#7dff8f";
  ctx.beginPath();
  ctx.arc(mx, gy + 6, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "700 11px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("◀ 왼쪽", gx, gy - 6);
  ctx.textAlign = "right";
  ctx.fillText("오른쪽 ▶", gx + gw, gy - 6);

  ctx.restore();
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(160,20,20,${fx.flash * (calm ? 0.18 : 0.38)})`;
    ctx.fillRect(0, 0, w, h);
  }
  void GUSTS;
}

export default function BalanceMission(props: MissionProps & BoatExtra) {
  const { difficulty, failures, reducedMotion, onSuccess, onFail, onExit, input } = props;
  const [phase, setPhase] = useState<FramePhase>("intro");
  const [localFails, setLocalFails] = useState(0);
  const [muted, setMuted] = useState(false);
  const totalFails = failures + localFails;
  const cfg = useMemo(() => makeBalanceConfig({ difficulty, failures: totalFails, reducedMotion }), [difficulty, totalFails, reducedMotion]);
  const [hud, setHud] = useState({ hp: cfg.maxHp, progress: 0, banner: "", hint: "" });
  // 균형은 누르는 동안만 기울이므로 쉬운 모드의 "기울이기 유지"는 쓰지 않는다.
  const ctl = useControls({ external: input ?? null, easy: false, enabled: phase === "run" });
  const { wrapRef, canvasRef, size } = useCanvasSize();
  const synth = useRef<Synth | null>(null);
  const stateRef = useRef<BalanceState>(initBalance(cfg));
  const fxRef = useRef<Fx>({ flash: 0, shake: 0, dust: [] });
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
    stateRef.current = fromFailure ? restartBalance(c, stateRef.current) : initBalance(c);
    fxRef.current = { flash: 0, shake: 0, dust: [] };
    doneRef.current = { success: false, fail: false };
    setHud({ hp: stateRef.current.hp, progress: stateRef.current.p / BL.length, banner: "", hint: "" });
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
    let warnKey = "";
    const wind = synth.current?.loop("water") ?? { update: () => {}, stop: () => {} };
    const say = (t: string, ms = 1400) => {
      bannerUntil = performance.now() + ms;
      setHud((h) => ({ ...h, banner: t }));
    };
    const react = (events: BalanceEvent[]) => {
      const sy = synth.current;
      const fx = fxRef.current;
      for (const ev of events) {
        if (ev.type === "jump") {
          sy?.jump();
          vibrate(20);
        } else if (ev.type === "land") {
          sy?.land();
          vibrate(25);
        } else if (ev.type === "fall") {
          sy?.thud();
          vibrate(80);
          fx.flash = 1;
          fx.shake = 1;
          say(ev.reason === "gap" ? "판자가 없었어요! 괜찮아요!" : "휘청! 괜찮아요!");
        } else if (ev.type === "gust") {
          sy?.noise(0.5, { freq: 700, slideTo: 300, gain: 0.2 });
        } else if (ev.type === "checkpoint") {
          sy?.chime();
          say("체크포인트");
        } else if (ev.type === "win") {
          sy?.fanfare();
        } else if (ev.type === "fail") {
          sy?.fail();
        }
      }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtReal = Math.min(0.25, (now - last) / 1000);
      last = now;
      acc += dtReal;
      const c = cfgRef.current;
      const jump = ctl.consume("act") + ctl.consume("up") > 0;
      ctl.consume("left");
      ctl.consume("right");
      const brace = ctl.isDown("down");
      const tilt = ctl.tiltTarget();
      let s = stateRef.current;
      let steps = 0;
      let first = true;
      while (acc >= BL.dt && steps < BL.maxCatchUpSteps) {
        s = stepBalance(c, s, first ? { tilt, jump, brace } : { ...NO_BALANCE_INPUT, tilt, brace });
        first = false;
        if (s.events.length) react(s.events);
        acc -= BL.dt;
        steps++;
        if (s.status !== "running") break;
      }
      if (steps === BL.maxCatchUpSteps) acc = 0;
      stateRef.current = s;
      const fx = fxRef.current;
      fx.flash = Math.max(0, fx.flash - dtReal * 1.6);
      fx.shake = Math.max(0, fx.shake - dtReal * 3);
      wind.update(Math.min(1, Math.abs(s.gustLive) / 3.6) * 0.8, 0);
      const { w, h, dpr } = size.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, w, h, c, s, fx, now / 1000, reducedMotion);
      if (now - hudAt > 90 || s.status !== "running") {
        hudAt = now;
        const warn = nextWarning(s, c);
        const key = warn ? `${warn.kind}${"dir" in warn ? warn.dir : ""}` : "";
        if (key && key !== warnKey) synth.current?.warn(warn!.kind === "gap" ? "jump" : "tilt");
        warnKey = key;
        const hint = warn ? (warn.kind === "gap" ? "빈 판자! Space로 점프" : warn.dir > 0 ? "바람이 오른쪽으로 밀어요 → 로 받쳐요" : "← 바람이 왼쪽으로 밀어요, ◀ 로 받쳐요") : "";
        setHud((p) => {
          const banner = now > bannerUntil ? "" : p.banner;
          const progress = s.p / BL.length;
          if (p.hp === s.hp && p.banner === banner && p.hint === hint && Math.abs(p.progress - progress) < 0.004) return p;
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
    return () => {
      cancelAnimationFrame(raf);
      wind.stop();
    };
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
      title="외나무다리"
      tone="bg-[#2d2a6e]"
      hearts={hud.hp}
      maxHearts={cfg.maxHp}
      progress={hud.progress}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      stage={
        <div ref={wrapRef} className="absolute inset-0">
          <canvas ref={canvasRef} className="absolute inset-0 size-full" role="img" aria-label="외나무다리 장면" />
        </div>
      }
      hint={hud.hint}
      banner={hud.banner}
      phase={phase}
      intro={{
        title: "외나무다리 건너기",
        lines: [
          "자동으로 걸어가요. 바람이 밀면 몸이 기울어요",
          "기울어지는 쪽(←/→)을 눌러 받쳐 주면 균형이 돌아와요",
          "빈 판자는 Space로 뛰어넘고, ↓를 누르면 천천히 버텨요",
          cfg.easy ? "쉬운 모드: 바람이 약하고 점프는 자동이에요" : "떨어져도 가까운 깃발에서 다시 시작해요",
        ],
        startLabel: "건너기!",
      }}
      winLines={["다리를 무사히 건넜어요!"]}
      failLines={["괜찮아요, 마지막 깃발에서 다시 시작해요", "다시 할수록 바람이 약해져요"]}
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
      keyHint="←/→ 받쳐 균형 잡기 · Space 점프 · ↓ 버티기"
      footer={
        <div className="flex items-stretch gap-2">
          <div className="grid flex-1 grid-cols-3 gap-2">
            <PadButton ctl={ctl} name="left" id="bal-left" label="◀" sub="왼쪽 받치기" className="h-16 sm:h-14" />
            <PadButton ctl={ctl} name="down" id="bal-brace" label="버티기" sub="↓ 천천히" className="h-16 sm:h-14" />
            <PadButton ctl={ctl} name="right" id="bal-right" label="▶" sub="오른쪽 받치기" className="h-16 sm:h-14" />
          </div>
          <PadButton ctl={ctl} name="act" id="bal-jump" label="점프" sub="Space" tone="accent" className="h-16 w-[28%] text-lg sm:h-14 sm:w-1/4" />
        </div>
      }
    />
  );
}
