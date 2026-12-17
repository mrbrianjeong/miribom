"use client";

import { Smartphone } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  MC,
  initState,
  layoutTrack,
  makeConfig,
  nextHazard,
  restartFromCheckpoint,
  step,
  TRACKS,
  type CartState,
  type Hazard,
  type SimEvent,
} from "@/lib/quest/minecart";
import { Synth, vibrate } from "@/lib/quest/minecart-audio";
import { MAX_FAILURES_BEFORE_SKIP, type MissionProps } from "@/lib/quest/types";
import { drawScene, newFx } from "./minecart-scene";
import { Hearts, Overlay, PadButton, SoundToggle, useCanvasSize } from "./mission-chrome";
import { useControls, type ExternalInput } from "./use-controls";

export type ExtraMissionProps = { input?: ExternalInput; holdInsteadOfMash?: boolean };

type Phase = "intro" | "run" | "won" | "failed";

type Hud = { hearts: number; max: number; progress: number; gems: number; banner: string; checkpoint: number };

const HINT: Record<Hazard["kind"], (h: Hazard) => string> = {
  jump: () => "점프! (Space)",
  hill: () => "연타! (Space)",
  tilt: (h) => (h.side === "right" ? "오른쪽으로 ▶ 기울이기" : "◀ 왼쪽으로 기울이기"),
  fork: () => "◀ 위쪽 길 · 아래쪽 길 ▶",
};

const INTRO: Record<"MC1" | "MC2", string[]> = {
  MC1: [
    "←/→ 기울이기 · Space 점프 / 오르막 연타",
    "끊어진 구간은 Space로 점프, 오르막은 Space 연타",
    "왼쪽 레일이 끊기면 ▶ 오른쪽으로 기울여 건너요",
  ],
  MC2: [
    "점프와 연타와 기울이기를 섞어서 달려요",
    "한쪽 레일이 번갈아 끊겨요. 끊긴 반대쪽으로 기울이세요",
    "마지막엔 내리막에서 속도를 모아 큰 점프",
  ],
};

const noopSubscribe = () => () => {};
const sensorSnapshot = () =>
  typeof window !== "undefined" && "DeviceOrientationEvent" in window && !!window.matchMedia?.("(pointer: coarse)").matches;

export function MinecartMission(props: MissionProps & ExtraMissionProps & { track: "MC1" | "MC2" }) {
  const { track, difficulty, failures, reducedMotion, onSuccess, onFail, onExit, input, holdInsteadOfMash } = props;
  const [phase, setPhase] = useState<Phase>("intro");
  const [localFails, setLocalFails] = useState(0);
  const [muted, setMuted] = useState(false);
  const [sensorOn, setSensorOn] = useState(false);
  const [hud, setHud] = useState<Hud>({ hearts: 3, max: 3, progress: 0, gems: 0, banner: "", checkpoint: 0 });
  const [hint, setHint] = useState("");

  const sensorSupported = useSyncExternalStore(noopSubscribe, sensorSnapshot, () => false);

  const layout = useMemo(() => layoutTrack(TRACKS[track]), [track]);
  const totalFails = failures + localFails;
  const cfg = useMemo(
    () => makeConfig({ difficulty, failures: totalFails, reducedMotion, holdInsteadOfMash }),
    [difficulty, totalFails, reducedMotion, holdInsteadOfMash],
  );

  const ctl = useControls({ external: input ?? null, easy: cfg.easy, enabled: phase === "run" });
  const { wrapRef, canvasRef, size } = useCanvasSize();
  const synth = useRef<Synth | null>(null);
  const stateRef = useRef<CartState>(initState(layout, cfg));
  const fxRef = useRef(newFx());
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

  const startRun = useCallback(
    (fromFailure: boolean) => {
      synth.current?.resume();
      const c = cfgRef.current;
      const next = fromFailure ? restartFromCheckpoint(layout, c, stateRef.current) : initState(layout, c);
      stateRef.current = next;
      fxRef.current = newFx();
      doneRef.current = { success: false, fail: false };
      setHud({ hearts: next.hearts, max: c.maxHearts, progress: next.x / layout.length, gems: next.gems, banner: "", checkpoint: next.checkpoint });
      setPhase("run");
    },
    [layout],
  );

  const toggleSensor = useCallback(async () => {
    if (sensorOn) {
      ctl.setSensor(false);
      setSensorOn(false);
      return;
    }
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      if (typeof DOE.requestPermission === "function") {
        const res = await DOE.requestPermission();
        if (res !== "granted") return; // 거부되면 버튼 조작으로 그대로 진행
      }
      ctl.setSensor(true);
      setSensorOn(true);
    } catch {
      /* 센서가 없으면 버튼으로 진행 */
    }
  }, [ctl, sensorOn]);

  // ---------------------------------------------------------------- 게임 루프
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
    let warnedKey = "";
    let lastTie = -1;
    const loop = synth.current?.loop("wheels") ?? { update: () => {}, stop: () => {} };

    const say = (text: string, ms = 1400) => {
      bannerUntil = performance.now() + ms;
      setHud((h) => ({ ...h, banner: text }));
    };

    const react = (events: SimEvent[], s: CartState) => {
      const fx = fxRef.current;
      const sy = synth.current;
      for (const ev of events) {
        switch (ev.type) {
          case "jump":
            sy?.jump();
            vibrate(20);
            break;
          case "land":
            sy?.land();
            vibrate(30);
            fx.landSquash = 1;
            fx.staticSpark = 0.4;
            if (!reducedMotion) {
              const { w, h } = size.current;
              for (let i = 0; i < 14; i++)
                fx.sparks.push({ x: w * 0.28 + (Math.random() - 0.5) * 30, y: h * 0.66 + h * 0.06, vx: (Math.random() - 0.2) * 160, vy: -Math.random() * 180, life: 0.5, max: 0.5 });
            }
            break;
          case "mash":
            sy?.mash();
            break;
          case "fall":
          case "tilt-hit":
          case "stall":
            sy?.thud();
            vibrate(80);
            fx.flash = 1;
            fx.shake = 1;
            say("괜찮아요!");
            break;
          case "checkpoint":
            sy?.chime();
            vibrate(40);
            fx.checkpointGlow = 1;
            say("체크포인트");
            break;
          case "fork":
            sy?.tone(660, 0.1, { gain: 0.1 });
            break;
          case "win":
            sy?.fanfare();
            break;
          case "fail":
            sy?.fail();
            break;
        }
      }
      void s;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtReal = Math.min(0.25, (now - last) / 1000);
      last = now;
      acc += dtReal;
      let steps = 0;
      let s = stateRef.current;
      const c = cfgRef.current;
      while (acc >= MC.dt && steps < MC.maxCatchUpSteps) {
        const acts = ctl.consume("act") + ctl.consume("up");
        const holdDown = ctl.isDown("act") || ctl.isDown("up");
        s = step(layout, c, s, { tilt: ctl.tiltTarget(), acts, hold: c.holdMash && holdDown });
        if (s.events.length) react(s.events, s);
        acc -= MC.dt;
        steps++;
        if (s.status !== "running") break;
      }
      if (steps === MC.maxCatchUpSteps) acc = 0;
      stateRef.current = s;
      const fx = fxRef.current;

      // 효과 시간 흐름
      fx.shake = Math.max(0, fx.shake - dtReal * 3);
      fx.flash = Math.max(0, fx.flash - dtReal * 1.6);
      fx.landSquash = Math.max(0, fx.landSquash - dtReal * 6);
      fx.checkpointGlow = Math.max(0, fx.checkpointGlow - dtReal);
      fx.staticSpark = Math.max(0, fx.staticSpark - dtReal);
      for (const p of fx.sparks) {
        p.life -= dtReal;
        p.x += p.vx * dtReal;
        p.y += p.vy * dtReal;
        p.vy += 500 * dtReal;
      }
      fx.sparks = fx.sparks.filter((p) => p.life > 0);
      if (!reducedMotion && s.air <= 0 && s.v > 7 && Math.random() < dtReal * 20) {
        const { w, h } = size.current;
        fx.sparks.push({ x: w * 0.28 + 18, y: h * 0.66 + h * 0.06, vx: -120 - Math.random() * 120, vy: -60 - Math.random() * 80, life: 0.35, max: 0.35 });
      }

      // 레일 이음새 소리와 바퀴 소리
      const speed01 = Math.max(0, Math.min(1, (s.v - 3) / 6));
      const tie = Math.floor(s.x / 1.2);
      if (tie !== lastTie) {
        lastTie = tie;
        if (s.air <= 0) synth.current?.clack(speed01);
      }
      loop.update(s.air > 0 ? speed01 * 0.3 : speed01, s.tilt);

      // 경고 신호(시간 기준: 항상 경고 시간 이상 앞에서 보인다)
      const hz = nextHazard(layout, s.x, s.v, s.choices, c.warnLead);
      const hzKey = hz ? `${hz.kind}@${hz.start}` : "";
      if (hz && hzKey !== warnedKey) {
        warnedKey = hzKey;
        if (hz.kind !== "fork") synth.current?.warn(hz.kind);
      } else if (!hz) warnedKey = "";

      const { w, h, dpr } = size.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene({ ctx, w, h, layout, cfg: c, state: s, fx, time: now / 1000, reducedMotion, hazard: hz });

      if (now - hudAt > 90 || s.status !== "running") {
        hudAt = now;
        setHud((prevHud) => {
          const banner = now > bannerUntil ? "" : prevHud.banner;
          if (
            prevHud.hearts === s.hearts &&
            prevHud.gems === s.gems &&
            prevHud.banner === banner &&
            prevHud.checkpoint === s.checkpoint &&
            Math.abs(prevHud.progress - s.x / layout.length) < 0.004
          )
            return prevHud;
          return { hearts: s.hearts, max: c.maxHearts, progress: s.x / layout.length, gems: s.gems, banner, checkpoint: s.checkpoint };
        });
        setHint(hz ? HINT[hz.kind](hz) : "");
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
      loop.stop();
    };
  }, [phase, layout, canvasRef, size, ctl, reducedMotion]);

  // 결과 알림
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

  const title = TRACKS[track].title;
  const label = track === "MC1" ? "대운" : "커리어";
  const skipOpen = totalFails >= MAX_FAILURES_BEFORE_SKIP;
  const showStatic = phase !== "intro";

  return (
    <div className="relative flex h-full min-h-0 w-full select-none flex-col overflow-hidden bg-[#0b0a1f] text-white">
      <header className="flex shrink-0 items-center gap-2 px-3 py-1.5 text-xs">
        <span className="font-bold">
          {track} · {title}
        </span>
        <Hearts value={hud.hearts} max={hud.max} />
        <div className="mx-1 h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(hud.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="진행">
          <div className="h-full rounded-full bg-amber-300" style={{ width: `${Math.min(100, hud.progress * 100)}%` }} />
        </div>
        {hud.gems > 0 ? <span aria-label={`보석 ${hud.gems}개`}>◆ {hud.gems}</span> : null}
        {sensorSupported ? (
          <button
            type="button"
            onClick={toggleSensor}
            aria-pressed={sensorOn}
            aria-label="기기 기울기로 조작"
            className={`grid size-8 place-items-center rounded-md ${sensorOn ? "bg-amber-400 text-amber-950" : "bg-white/10"}`}
          >
            <Smartphone className="size-4" />
          </button>
        ) : null}
        <SoundToggle muted={muted} onToggle={() => setMuted((m) => !m)} />
      </header>

      <div ref={wrapRef} className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-label="광산철도 장면" role="img" />
        {showStatic && hint ? (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center" aria-live="polite">
            <span className="rounded-full border-2 border-amber-950 bg-amber-300 px-4 py-1 text-base font-extrabold text-amber-950 shadow-lg">
              {hint}
            </span>
          </div>
        ) : null}
        {hud.banner ? (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center" aria-live="assertive">
            <span className="rounded-xl bg-black/60 px-4 py-2 text-xl font-extrabold">{hud.banner}</span>
          </div>
        ) : null}
        {phase === "intro" ? (
          <Overlay
            title={`${label} 광산철도`}
            lines={INTRO[track]}
            actions={[{ label: "출발!", onClick: () => startRun(false) }, { label: "나가기", onClick: onExit, variant: "outline" }]}
          />
        ) : null}
        {phase === "won" ? <Overlay tone="win" title="도착했어요!" lines={[`${label} 카드를 받아요`, hud.gems ? `보석 ${hud.gems}개` : ""].filter(Boolean)} actions={[]} /> : null}
        {phase === "failed" ? (
          <Overlay
            tone="fail"
            title="카트가 멈췄어요"
            lines={[
              "괜찮아요, 마지막 체크포인트에서 다시 달려요",
              totalFails > 0 ? `다시 할수록 신호가 길어지고 오르막이 쉬워져요` : "",
            ].filter(Boolean)}
            actions={[
              {
                label: "다시 달리기",
                onClick: () => {
                  setLocalFails((n) => n + 1);
                  // cfg는 다음 렌더에서 갱신되므로 다음 틱에 시작한다
                  window.setTimeout(() => startRun(true), 0);
                },
              },
              ...(skipOpen || totalFails + 1 >= MAX_FAILURES_BEFORE_SKIP
                ? [{ label: "그냥 지나가기", onClick: onSuccess, variant: "outline" as const }]
                : []),
              { label: "나가기", onClick: onExit, variant: "outline" as const },
            ]}
          />
        ) : null}
      </div>

      <footer className="shrink-0 px-3 pb-2 pt-1">
        <p className="mb-1 hidden text-center text-xs text-white/60 sm:block">←/→ 기울이기 · Space 점프·연타{cfg.easy ? " · 쉬운 모드: 점프 자동, 연타는 누르고 있기, 기울이기는 한 번 눌러 유지" : ""}</p>
        <div className="flex items-stretch gap-3">
          <div className="grid flex-1 grid-cols-2 gap-2">
            <PadButton ctl={ctl} name="left" id="left" label="◀" sub="왼쪽 기울이기" className="h-16 sm:h-14" />
            <PadButton ctl={ctl} name="right" id="right" label="▶" sub="오른쪽 기울이기" className="h-16 sm:h-14" />
          </div>
          <PadButton ctl={ctl} name="act" id="act" label="점프 / 연타" sub="Space" tone="accent" className="h-16 w-[42%] text-lg sm:h-14 sm:w-1/3" />
        </div>
      </footer>
    </div>
  );
}

