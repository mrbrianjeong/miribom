"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BT,
  RIVER,
  initBoat,
  makeBoatConfig,
  restartBoat,
  stepBoat,
  upcoming,
  type BoatEvent,
  type BoatState,
} from "@/lib/quest/boat";
import { Synth, vibrate } from "@/lib/quest/minecart-audio";
import { MAX_FAILURES_BEFORE_SKIP, type MissionProps } from "@/lib/quest/types";
import { Hearts, Overlay, PadButton, SoundToggle, useCanvasSize } from "../mine/mission-chrome";
import { useControls, type ExternalInput } from "../mine/use-controls";
import { boatView, drawBoatScene, newBoatFx } from "./boat-scene";

type Phase = "intro" | "run" | "won" | "failed";
type Hud = { hp: number; max: number; progress: number; petals: number; banner: string; section: string; whirl: { need: "L" | "R"; progress: number; total: number } | null };

const WARN: Record<string, string> = { rock: "바위", reef: "암초", croc: "악어", hippo: "하마" };

export type BoatExtra = { input?: ExternalInput; holdInsteadOfMash?: boolean };

export default function BoatMission(props: MissionProps & BoatExtra) {
  const { difficulty, failures, reducedMotion, onSuccess, onFail, onExit, input, holdInsteadOfMash } = props;
  const [phase, setPhase] = useState<Phase>("intro");
  const [localFails, setLocalFails] = useState(0);
  const [muted, setMuted] = useState(false);
  const [hint, setHint] = useState("");
  const totalFails = failures + localFails;
  const cfg = useMemo(() => makeBoatConfig({ difficulty, failures: totalFails, reducedMotion }), [difficulty, totalFails, reducedMotion]);
  const [hud, setHud] = useState<Hud>({ hp: cfg.maxHp, max: cfg.maxHp, progress: 0, petals: 0, banner: "", section: RIVER.sections[0].name, whirl: null });

  const ctl = useControls({ external: input ?? null, easy: cfg.easy, enabled: phase === "run" });
  const { wrapRef, canvasRef, size } = useCanvasSize();
  const synth = useRef<Synth | null>(null);
  const stateRef = useRef<BoatState>(initBoat(cfg));
  const fxRef = useRef(newBoatFx());
  const cfgRef = useRef(cfg);
  const doneRef = useRef({ success: false, fail: false });
  const repeatHold = cfg.easy || !!holdInsteadOfMash;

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
    const next = fromFailure ? restartBoat(c, stateRef.current) : initBoat(c);
    stateRef.current = next;
    fxRef.current = newBoatFx();
    doneRef.current = { success: false, fail: false };
    setHud({ hp: next.hp, max: c.maxHp, progress: next.y / RIVER.length, petals: next.petals, banner: "", section: RIVER.sections[next.section].name, whirl: null });
    setPhase("run");
  }, []);

  useEffect(() => {
    if (phase !== "run") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudAt = 0;
    let bannerUntil = 0;
    let altSide: "L" | "R" = "L";
    const hold = { L: 0, R: 0 };
    const water = synth.current?.loop("water") ?? { update: () => {}, stop: () => {} };
    const whirlLoop = { current: null as null | { update: (s: number, e?: number) => void; stop: () => void } };
    let pendingL = 0;
    let pendingR = 0;

    const say = (text: string, ms = 1500) => {
      bannerUntil = performance.now() + ms;
      setHud((h) => ({ ...h, banner: text }));
    };
    const react = (events: BoatEvent[]) => {
      const fx = fxRef.current;
      const sy = synth.current;
      const s = stateRef.current;
      for (const ev of events) {
        switch (ev.type) {
          case "stroke":
            sy?.splash(ev.rhythm ? 1.2 : 0.8);
            if (ev.side === "L") fx.oarL = 1;
            else fx.oarR = 1;
            if (!reducedMotion) fx.foam.push({ x: s.x + (ev.side === "L" ? -0.2 : 0.2), y: s.y - 0.1, r: 0.35, life: 0.6, max: 0.6 });
            if (ev.rhythm) say("좋은 리듬!", 700);
            break;
          case "hit":
            sy?.bump();
            vibrate(80);
            fx.flash = 1;
            fx.shake = 1;
            say(ev.kind === "croc" ? "악어다! 괜찮아요!" : ev.kind === "hippo" ? "하마! 괜찮아요!" : ev.kind === "fall" ? "폭포 가장자리! 괜찮아요!" : "쿵! 괜찮아요!");
            break;
          case "scrape":
            sy?.noise(0.15, { freq: 400, gain: 0.12 });
            break;
          case "whirl-in":
            sy?.gulp();
            say("소용돌이! 반대쪽 노를 연달아 저어요", 2200);
            break;
          case "whirl-out":
            sy?.chime();
            say(ev.escaped ? "빠져나왔어요!" : "소용돌이가 풀렸어요");
            break;
          case "petal":
            sy?.petal();
            vibrate(15);
            break;
          case "section":
            sy?.tone(660, 0.12, { gain: 0.1 });
            say(RIVER.sections.find((q) => q.id === ev.id)?.name ?? "", 1500);
            if (ev.id === "falls") sy?.roar();
            break;
          case "fork":
            say(ev.branch === "left" ? "왼쪽 길: 길지만 평탄해요" : "오른쪽 길: 짧지만 바위가 많아요", 1800);
            break;
          case "win":
            sy?.fanfare();
            break;
          case "fail":
            sy?.fail();
            break;
        }
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtReal = Math.min(0.25, (now - last) / 1000);
      last = now;
      acc += dtReal;
      const c = cfgRef.current;
      // 새 입력: 키·버튼 누름 + (쉬운 모드) 누르고 있으면 자동 반복. Space는 좌우 번갈아 한 번씩.
      pendingL += ctl.consume("left");
      pendingR += ctl.consume("right");
      const act = ctl.consume("act") + ctl.consume("up");
      for (let i = 0; i < act; i++) {
        if (altSide === "L") pendingL += 1;
        else pendingR += 1;
        altSide = altSide === "L" ? "R" : "L";
      }
      if (repeatHold) {
        for (const side of ["L", "R"] as const) {
          const down = ctl.isDown(side === "L" ? "left" : "right");
          if (down) {
            hold[side] += dtReal;
            if (hold[side] > 0.45) {
              hold[side] -= 0.42;
              if (side === "L") pendingL += 1;
              else pendingR += 1;
            }
          } else hold[side] = 0;
        }
      }
      let s = stateRef.current;
      let steps = 0;
      while (acc >= BT.dt && steps < BT.maxCatchUpSteps) {
        const input = { left: pendingL > 0 ? 1 : 0, right: pendingR > 0 && pendingL <= 0 ? 1 : 0 };
        // 쿨다운이 풀려 실제로 저어지면 대기열을 하나 줄인다
        const before = s.stats.strokes;
        s = stepBoat(c, s, input);
        if (s.stats.strokes > before) {
          if (input.left) pendingL -= 1;
          else pendingR -= 1;
        } else if (s.cooldown <= 0) {
          pendingL = 0;
          pendingR = 0;
        }
        pendingL = Math.min(pendingL, 2);
        pendingR = Math.min(pendingR, 2);
        stateRef.current = s;
        if (s.events.length) react(s.events);
        acc -= BT.dt;
        steps++;
        if (s.status !== "running") break;
      }
      if (steps === BT.maxCatchUpSteps) acc = 0;
      stateRef.current = s;
      const fx = fxRef.current;
      fx.oarL = Math.max(0, fx.oarL - dtReal * 3.5);
      fx.oarR = Math.max(0, fx.oarR - dtReal * 3.5);
      fx.flash = Math.max(0, fx.flash - dtReal * 1.6);
      fx.shake = Math.max(0, fx.shake - dtReal * 3);
      for (const f of fx.foam) f.life -= dtReal;
      fx.foam = fx.foam.filter((f) => f.life > 0);

      water.update(Math.min(1, s.v / 6), 0);
      if (s.whirl && !whirlLoop.current) whirlLoop.current = synth.current?.loop("whirl") ?? null;
      if (!s.whirl && whirlLoop.current) {
        whirlLoop.current.stop();
        whirlLoop.current = null;
      }
      whirlLoop.current?.update(0.6, 0);

      const { w, h, dpr } = size.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBoatScene({ ctx, w, h, cfg: c, state: s, fx, time: now / 1000, reducedMotion });

      if (now - hudAt > 90 || s.status !== "running") {
        hudAt = now;
        const near = upcoming(c, s, Math.max(4, s.v * c.warnLead)).filter((u) => u.y > s.y)[0];
        setHint(s.whirl ? "" : near ? `${WARN[near.o.kind]} 조심!` : "");
        setHud((p) => {
          const banner = now > bannerUntil ? "" : p.banner;
          const whirl = s.whirl ? { need: (s.whirl.dir > 0 ? "R" : "L") as "L" | "R", progress: Math.floor(s.whirl.progress), total: c.whirlNeed } : null;
          const progress = s.y / RIVER.length;
          if (p.hp === s.hp && p.petals === s.petals && p.banner === banner && Math.abs(p.progress - progress) < 0.004 && p.whirl?.progress === whirl?.progress && !!p.whirl === !!whirl) return p;
          return { hp: s.hp, max: c.maxHp, progress, petals: s.petals, banner, section: RIVER.sections[s.section].name, whirl };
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
      water.stop();
      whirlLoop.current?.stop();
    };
  }, [phase, canvasRef, size, ctl, reducedMotion, repeatHold]);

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

  const skipOpen = totalFails + 1 >= MAX_FAILURES_BEFORE_SKIP;
  void boatView;

  return (
    <div className="relative flex h-full min-h-0 w-full select-none flex-col overflow-hidden bg-[#10465c] text-white">
      <header className="flex shrink-0 items-center gap-2 px-3 py-1.5 text-xs">
        <span className="font-bold">B1 · {hud.section}</span>
        <Hearts value={hud.hp} max={hud.max} />
        <div className="mx-1 h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-label="진행" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.progress * 100)}>
          <div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, hud.progress * 100)}%` }} />
        </div>
        {hud.petals > 0 ? <span aria-label={`꽃잎 ${hud.petals}장`}>✿ {hud.petals}</span> : null}
        <SoundToggle muted={muted} onToggle={() => setMuted((m) => !m)} />
      </header>

      <div ref={wrapRef} className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 size-full" role="img" aria-label="강물 장면" />
        {phase === "run" && (hint || hud.whirl) ? (
          <div className="pointer-events-none absolute inset-x-0 top-9 flex justify-center" aria-live="polite">
            <span className="rounded-full border-2 border-amber-950 bg-amber-300 px-4 py-1 text-base font-extrabold text-amber-950 shadow-lg">
              {hud.whirl ? `${hud.whirl.need === "R" ? "오른쪽 ▶" : "◀ 왼쪽"} 노를 연달아! ${"●".repeat(hud.whirl.progress)}${"○".repeat(Math.max(0, hud.whirl.total - hud.whirl.progress))}` : hint}
            </span>
          </div>
        ) : null}
        {hud.banner ? (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center" aria-live="assertive">
            <span className="rounded-xl bg-black/55 px-4 py-2 text-lg font-extrabold">{hud.banner}</span>
          </div>
        ) : null}
        {phase === "intro" ? (
          <Overlay
            title="강물 건너기"
            lines={[
              "왼쪽·오른쪽 노를 번갈아 저으면 앞으로 쭉 나가요",
              "한쪽 노만 저으면 반대쪽으로 꺾여요",
              "바위, 암초, 악어, 하마를 피해 폭포 앞 가운데 물길로!",
              cfg.easy ? "쉬운 모드: 한 쪽만 연타해도 곧게 나가요" : "소용돌이에 빠지면 반대쪽 노를 연달아 저어요",
            ]}
            actions={[{ label: "배 타기!", onClick: () => startRun(false) }, { label: "나가기", onClick: onExit, variant: "outline" }]}
          />
        ) : null}
        {phase === "won" ? <Overlay tone="win" title="부두에 도착!" lines={["연애 카드를 받아요", hud.petals ? `꽃잎 ${hud.petals}장` : ""].filter(Boolean)} actions={[]} /> : null}
        {phase === "failed" ? (
          <Overlay
            tone="fail"
            title="배가 가라앉았어요"
            lines={["괜찮아요, 이 구간 처음에서 다시 저어요", "다시 할수록 장애물이 하나씩 줄어요"]}
            actions={[
              {
                label: "다시 젓기",
                onClick: () => {
                  setLocalFails((n) => n + 1);
                  window.setTimeout(() => startRun(true), 0);
                },
              },
              ...(skipOpen ? [{ label: "그냥 건너가기", onClick: onSuccess, variant: "outline" as const }] : []),
              { label: "나가기", onClick: onExit, variant: "outline" as const },
            ]}
          />
        ) : null}
      </div>

      <footer className="shrink-0 px-3 pb-2 pt-1">
        <p className="mb-1 hidden text-center text-xs text-white/70 sm:block">←/→ (A/D) 왼쪽·오른쪽 노 · Space 번갈아 젓기 · 번갈아 저으면 직진</p>
        <div className="grid grid-cols-2 gap-3">
          <PadButton ctl={ctl} name="left" id="oar-left" label="◀ 왼쪽 노" sub="저으면 오른쪽으로 꺾여요" className="h-16 sm:h-14" />
          <PadButton ctl={ctl} name="right" id="oar-right" label="오른쪽 노 ▶" sub="저으면 왼쪽으로 꺾여요" className="h-16 sm:h-14" />
        </div>
      </footer>
    </div>
  );
}
