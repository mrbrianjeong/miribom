"use client";

// The castle in first person: walk a floor with the keyboard, a mouse drag or the touch
// controls, find the guide, the mission and the stairs. Loaded lazily from the castle screen.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { SettingsIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import {
  EYE_HEIGHT, clampFov, clampPitch, compassX, defaultViewSettings, easeYaw, headBob, normalizeAngle, parseViewSettings, snapTarget, vignetteAmount, type ViewSettings,
} from "@/lib/game/camera";
import { CASTLE_FLOORS, slotPos } from "@/lib/game/castle-floors";
import {
  REACH, TILE, angleTo, blocked, cols, hotspotInReach, initWalk, speedOf, stepWalk, yawToNearest, type Hotspot, type WalkInput, type WalkState,
} from "@/lib/game/walk";
import { missionsAt } from "@/lib/quest/places";
import type { FloorId } from "@/lib/quest/types";

import { buildRoom, type RoomHandle } from "./castle-rooms";

const VIEW_KEY = "miribom.quest.view";
/** The hotspot the player left through, so coming back from a mission stands in front of it. */
const RETURN_KEY = "miribom.castle.return";

export type CastleWalkProps = {
  floor: FloorId;
  /** Hotspot ids that cannot be used yet (locked stairs) and the ones already done. */
  locked: ReadonlySet<string>;
  done: ReadonlySet<string>;
  reducedMotion: boolean;
  onMission: (missionId: string) => void;
  onFloor: (floor: FloorId) => void;
  onRoof: () => void;
  /** WebGL is not available: the caller shows the list instead. */
  onNoGl: () => void;
};

/** The hotspots of a floor in meters, with ids: guide, mission:<id>, bonus:<id>, stairs-up, stairs-down. */
export function floorHotspots(floor: FloorId): Hotspot[] {
  const l = CASTLE_FLOORS[floor];
  const list = missionsAt("castle", floor);
  const main = list.find((m) => !m.optional);
  const bonus = list.find((m) => m.optional);
  const out: Hotspot[] = [{ id: "guide", kind: "guide", label: `${l.guideName}와 이야기하기`, ...slotPos(l.slots.guide) }];
  if (main) out.push({ id: `mission:${main.id}`, kind: "mission", label: main.title, ...slotPos(l.slots.main) });
  if (bonus) out.push({ id: `bonus:${bonus.id}`, kind: "bonus", label: `${bonus.title} (보너스)`, ...slotPos(l.slots.bonus) });
  out.push(
    floor === 6
      ? { id: "stairs-up", kind: "door", label: "옥상으로 나가는 문", ...slotPos(l.slots.up) }
      : { id: "stairs-up", kind: "stairs-up", label: `${floor + 1}층으로 올라가기`, ...slotPos(l.slots.up) },
  );
  if (floor > 1) out.push({ id: "stairs-down", kind: "stairs-down", label: `${floor - 1}층으로 내려가기`, ...slotPos(l.slots.down) });
  return out;
}

const KEYS_PREVENT = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]);

export function CastleWalk({ floor, locked, done, reducedMotion, onMission, onFloor, onRoof, onNoGl }: CastleWalkProps) {
  const host = useRef<HTMLDivElement>(null);
  const compass = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const vignette = useRef<HTMLDivElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<Hotspot | null>(null);
  const [speech, setSpeech] = useState<string | null>(null);
  const [view, setView] = useState<ViewSettings>(() => defaultViewSettings(reducedMotion));
  const [panel, setPanel] = useState(false);
  const [stickUi, setStickUi] = useState<{ ox: number; oy: number; x: number; y: number } | null>(null);

  const hotspots = useMemo(() => floorHotspots(floor), [floor]);
  const hotRef = useRef(hotspots);
  const viewRef = useRef(view);
  const props = useRef({ locked, done, onMission, onFloor, onRoof, onNoGl, floor, reducedMotion });
  const act = useRef<() => void>(() => {});
  const engine = useRef<{ loadFloor: (f: FloorId, from: FloorId | null) => void; room: RoomHandle | null } | null>(null);
  const prevFloor = useRef<FloorId | null>(null);

  useEffect(() => {
    hotRef.current = hotspots;
    viewRef.current = view;
    props.current = { locked, done, onMission, onFloor, onRoof, onNoGl, floor, reducedMotion };
  });

  // Saved view settings come in after mount so the first paint matches the server.
  useEffect(() => {
    let saved: unknown = null;
    try {
      saved = JSON.parse(window.localStorage.getItem(VIEW_KEY) ?? "null");
    } catch {
      saved = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setView(parseViewSettings(saved, reducedMotion));
  }, [reducedMotion]);

  const change = useCallback((patch: Partial<ViewSettings>) => {
    setView((v) => {
      const next = { ...v, ...patch, fov: clampFov(patch.fov ?? v.fov) };
      try {
        window.localStorage.setItem(VIEW_KEY, JSON.stringify(next));
      } catch {
        // Storage can be blocked; the setting then lasts for this visit only.
      }
      return next;
    });
  }, []);

  // The engine: renderer, input and the frame loop. Created once; floors swap inside it.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      props.current.onNoGl();
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.insertBefore(renderer.domElement, el.firstChild);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block";
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(viewRef.current.fov, 1, 0.1, 80);
    camera.rotation.order = "YXZ";

    let walk: WalkState = initWalk(0, 0);
    let room: RoomHandle | null = null;
    let snap: number | null = null;
    let turnRate = 0;
    let lastYaw = 0;
    let curTarget: Hotspot | null = null;
    let speechTimer = 0;
    const keys = new Set<string>();
    const stick = { x: 0, y: 0 };
    let stickId: number | null = null;
    let stickOrigin = { x: 0, y: 0 };
    let look: { id: number; x: number; y: number; sx: number; sy: number; t: number; acc: number } | null = null;
    let lastTap = 0;
    const t0 = performance.now();
    let prev = t0;
    let raf = 0;
    let slow = 0;

    const dirTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z));

    const loadFloor = (f: FloorId, from: FloorId | null) => {
      if (room) {
        scene.remove(room.group);
        room.dispose();
      }
      const l = CASTLE_FLOORS[f];
      room = buildRoom(f, hotRef.current);
      scene.add(room.group);
      scene.background = room.background;
      scene.fog = room.fog;
      room.setStates(props.current.locked, props.current.done);
      const cx = (cols(l.map) * TILE) / 2;
      const cz = (l.map.length * TILE) / 2;
      let p = slotPos(l.slots.spawn);
      let faceYaw: number | null = null;
      let back: string | null = null;
      try {
        back = window.sessionStorage.getItem(RETURN_KEY);
        window.sessionStorage.removeItem(RETURN_KEY);
      } catch {
        back = null;
      }
      const returned = from === null ? hotRef.current.find((h) => h.id === back) : undefined;
      if (returned) {
        // Stand 1.6 m from the object, on the room-center side, looking at it.
        const a = Math.atan2(cx - returned.x, cz - returned.z);
        const cand = { x: returned.x + Math.sin(a) * 1.6, z: returned.z + Math.cos(a) * 1.6 };
        if (!blocked(l.map, cand.x, cand.z)) {
          p = cand;
          faceYaw = dirTo(cand.x, cand.z, returned.x, returned.z);
        }
      } else if (from !== null) {
        const s = slotPos(from < f ? l.slots.down : l.slots.up);
        // Step one meter toward the room center so the player does not stand on the stairs.
        const a = Math.atan2(cx - s.x, cz - s.z);
        const cand = { x: s.x + Math.sin(a) * 1.1, z: s.z + Math.cos(a) * 1.1 };
        p = blocked(l.map, cand.x, cand.z) ? s : cand;
      }
      walk = initWalk(p.x, p.z, faceYaw ?? (from === null ? l.slots.spawn.yaw : dirTo(p.x, p.z, cx, cz)));
      lastYaw = walk.yaw;
      snap = null;
      engine.current = { loadFloor, room };
      if (fade.current) {
        fade.current.style.transition = "none";
        fade.current.style.opacity = "1";
        requestAnimationFrame(() => {
          if (!fade.current) return;
          fade.current.style.transition = "opacity 300ms";
          fade.current.style.opacity = "0";
        });
      }
    };
    engine.current = { loadFloor, room };

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    function interact(h: Hotspot) {
      const p = props.current;
      if (h.kind === "guide") {
        const list = missionsAt("castle", p.floor);
        const main = list.find((m) => !m.optional);
        setSpeech(`${CASTLE_FLOORS[p.floor].guideName}: ${main ? `${main.brief} 카드를 받으면 계단이 열려요.` : "천천히 둘러봐요."}`);
        window.clearTimeout(speechTimer);
        speechTimer = window.setTimeout(() => setSpeech(null), 5000);
      } else if (h.kind === "mission" || h.kind === "bonus") {
        try {
          window.sessionStorage.setItem(RETURN_KEY, h.id);
        } catch {
          // Without storage the player simply returns to the floor's start.
        }
        p.onMission(h.id.split(":")[1]);
      } else if (h.kind === "stairs-up" || h.kind === "door") {
        if (p.locked.has(h.id)) {
          setSpeech("이 층의 카드를 받으면 열려요.");
          window.clearTimeout(speechTimer);
          speechTimer = window.setTimeout(() => setSpeech(null), 3000);
        } else if (h.kind === "door") p.onRoof();
        else p.onFloor((p.floor + 1) as FloorId);
      } else if (h.kind === "stairs-down") p.onFloor((p.floor - 1) as FloorId);
    }
    act.current = () => {
      if (curTarget) interact(curTarget);
    };

    const faceNearest = () => {
      const y = yawToNearest(walk, hotRef.current);
      if (y !== null) snap = y;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const a = document.activeElement;
      if (a && (a.tagName === "INPUT" || a.tagName === "SELECT" || a.tagName === "TEXTAREA")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (KEYS_PREVENT.has(e.key)) e.preventDefault();
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!e.repeat) {
        if (viewRef.current.snapTurn && (k === "ArrowLeft" || k === "ArrowRight")) snap = snapTarget(snap ?? walk.yaw, k === "ArrowLeft" ? 1 : -1);
        if ((k === " " || k === "Enter") && a && a.tagName === "BUTTON") return;
        if (k === "e" || k === " " || k === "Enter") act.current();
        if (k === "r") faceNearest();
      }
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const onBlur = () => keys.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    const rect = () => el.getBoundingClientRect();
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-hud]")) return;
      const r = rect();
      if (e.pointerType === "touch" && e.clientX - r.left < r.width * 0.45 && stickId === null) {
        stickId = e.pointerId;
        stickOrigin = { x: e.clientX, y: e.clientY };
        setStickUi({ ox: e.clientX - r.left, oy: e.clientY - r.top, x: 0, y: 0 });
      } else if (!look) {
        look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), acc: 0 };
      } else return;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // The pointer may already be gone (fast taps); the drag still works without capture.
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId === stickId) {
        const dx = e.clientX - stickOrigin.x;
        const dy = e.clientY - stickOrigin.y;
        const m = Math.hypot(dx, dy);
        const k = m > 56 ? 56 / m : 1;
        stick.x = (dx * k) / 56;
        stick.y = (dy * k) / 56;
        const r = rect();
        setStickUi({ ox: stickOrigin.x - r.left, oy: stickOrigin.y - r.top, x: dx * k, y: dy * k });
      } else if (look && e.pointerId === look.id) {
        const dx = e.clientX - look.x;
        const dy = e.clientY - look.y;
        look.x = e.clientX;
        look.y = e.clientY;
        if (viewRef.current.snapTurn) {
          look.acc += dx;
          if (Math.abs(look.acc) > 70) {
            snap = snapTarget(snap ?? walk.yaw, look.acc > 0 ? 1 : -1);
            look.acc = 0;
          }
        } else {
          walk = { ...walk, yaw: walk.yaw + dx * 0.0055 };
          snap = null;
        }
        walk = { ...walk, pitch: clampPitch(walk.pitch + dy * 0.004) };
      }
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === stickId) {
        stickId = null;
        stick.x = stick.y = 0;
        setStickUi(null);
      } else if (look && e.pointerId === look.id) {
        const moved = Math.hypot(e.clientX - look.sx, e.clientY - look.sy);
        if (moved < 8 && performance.now() - look.t < 400) {
          const now = performance.now();
          if (now - lastTap < 320) faceNearest();
          lastTap = now;
          // A tap on a hotspot that is near enough uses it.
          const r = rect();
          let hit: Hotspot | null = null;
          let best = 70;
          for (const h of hotRef.current) {
            if (Math.hypot(h.x - walk.x, h.z - walk.z) > REACH * 1.4) continue;
            const v = new THREE.Vector3(h.x, 1.1, h.z).project(camera);
            if (v.z > 1) continue;
            const d = Math.hypot((v.x * 0.5 + 0.5) * r.width + r.left - e.clientX, (-v.y * 0.5 + 0.5) * r.height + r.top - e.clientY);
            if (d < best) {
              best = d;
              hit = h;
            }
          }
          if (hit) interact(hit);
        }
        look = null;
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    const drawCompass = () => {
      const c = compass.current;
      const g = c?.getContext("2d");
      if (!c || !g) return;
      const w = c.width;
      const h = c.height;
      g.clearRect(0, 0, w, h);
      g.font = "bold 13px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      const put = (rel: number, draw: (x: number) => void) => {
        const cx = compassX(normalizeAngle(rel));
        if (cx !== null) draw(w / 2 + (cx * w) / 2 * 0.96);
      };
      for (let i = 0; i < 24; i += 1) {
        put(i * (Math.PI / 12) - walk.yaw, (x) => {
          g.fillStyle = "rgba(255,255,255,0.5)";
          g.fillRect(x - 0.5, h - 7, 1, 5);
        });
      }
      ([["북", 0], ["서", Math.PI / 2], ["남", Math.PI], ["동", -Math.PI / 2]] as const).forEach(([t, a]) =>
        put(a - walk.yaw, (x) => {
          g.fillStyle = t === "북" ? "#ff8a8a" : "#fff";
          g.fillText(t, x, h / 2 - 2);
        }),
      );
      for (const hs of hotRef.current) {
        put(angleTo(walk, hs.x, hs.z), (x) => {
          g.fillStyle = hs.kind === "guide" ? "#9fe0ff" : hs.kind === "mission" || hs.kind === "bonus" ? "#ffd36b" : "#c7ffd0";
          g.beginPath();
          g.arc(x, h - 5, 3.2, 0, Math.PI * 2);
          g.fill();
        });
      }
      g.fillStyle = "#fff";
      g.fillRect(w / 2 - 1, 0, 2, 5);
    };
    const drawMini = () => {
      const c = mini.current;
      const g = c?.getContext("2d");
      if (!c || !g || !room) return;
      const S = c.width;
      const k = 5.2;
      g.clearRect(0, 0, S, S);
      g.save();
      g.beginPath();
      g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = "rgba(10,10,20,0.72)";
      g.fillRect(0, 0, S, S);
      g.translate(S / 2, S / 2);
      g.rotate(walk.yaw);
      g.scale(k, k);
      g.translate(-walk.x, -walk.z);
      const map = CASTLE_FLOORS[props.current.floor].map;
      g.fillStyle = "rgba(255,255,255,0.22)";
      for (let r = 0; r < map.length; r += 1) for (let col = 0; col < map[r].length; col += 1) if (map[r][col] !== "#") g.fillRect(col * TILE, r * TILE, TILE * 1.02, TILE * 1.02);
      for (const hs of hotRef.current) {
        g.fillStyle = hs.kind === "guide" ? "#9fe0ff" : hs.kind === "mission" || hs.kind === "bonus" ? "#ffd36b" : "#c7ffd0";
        g.beginPath();
        g.arc(hs.x, hs.z, 0.7, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      // View cone and the player arrow stay fixed: up is where you look.
      g.fillStyle = "rgba(255,230,150,0.28)";
      g.beginPath();
      g.moveTo(S / 2, S / 2);
      const half = (viewRef.current.fov * Math.PI) / 360;
      g.arc(S / 2, S / 2, S / 2 - 4, -Math.PI / 2 - half, -Math.PI / 2 + half);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(S / 2, S / 2 - 6);
      g.lineTo(S / 2 + 4.5, S / 2 + 5);
      g.lineTo(S / 2 - 4.5, S / 2 + 5);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.6)";
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
      g.stroke();
    };

    let frames = 0;
    let acc = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const nowMs = performance.now();
      const dt = Math.min(0.05, (nowMs - prev) / 1000);
      prev = nowMs;
      const v = viewRef.current;
      const down = (...n: string[]) => n.some((k) => keys.has(k));
      const input: WalkInput = {
        forward: (down("w", "ArrowUp") ? 1 : 0) - (down("s", "ArrowDown") ? 1 : 0) - stick.y,
        strafe: (down("d") ? 1 : 0) - (down("a") ? 1 : 0) + stick.x,
        turn: v.snapTurn ? 0 : (down("ArrowLeft") ? 1 : 0) - (down("ArrowRight") ? 1 : 0),
        run: down("Shift") || Math.hypot(stick.x, stick.y) > 0.95,
        speedScale: v.slowWalk ? 0.7 : 1,
      };
      input.forward = Math.max(-1, Math.min(1, input.forward));
      input.strafe = Math.max(-1, Math.min(1, input.strafe));
      walk = stepWalk(walk, input, dt, CASTLE_FLOORS[props.current.floor].map);
      if (snap !== null) {
        const next = easeYaw(walk.yaw, snap, dt);
        walk = { ...walk, yaw: next };
        if (next === snap) snap = null;
      }
      turnRate = dt > 0 ? (walk.yaw - lastYaw) / dt : 0;
      lastYaw = walk.yaw;
      const sp = speedOf(walk);
      camera.position.set(walk.x, EYE_HEIGHT + headBob(walk.stride, sp, v.headBob && !props.current.reducedMotion), walk.z);
      camera.rotation.set(walk.pitch, walk.yaw, 0);
      if (Math.abs(camera.fov - v.fov) > 0.01) {
        camera.fov = v.fov;
        camera.updateProjectionMatrix();
      }
      if (vignette.current) vignette.current.style.opacity = String(vignetteAmount(turnRate, sp, v.vignette));
      const t = (nowMs - t0) / 1000;
      room?.update(t);
      const hit = hotspotInReach(walk, hotRef.current);
      if (hit?.id !== curTarget?.id) {
        curTarget = hit;
        setTarget(hit);
      }
      renderer.render(scene, camera);
      drawCompass();
      drawMini();
      // Weak devices: after two seconds of slow frames, drop the pixel ratio once.
      frames += 1;
      acc += dt;
      if (frames === 90) {
        if (acc / frames > 1 / 30 && slow === 0) {
          slow = 1;
          renderer.setPixelRatio(1);
          resize();
        }
        frames = 0;
        acc = 0;
      }
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(speechTimer);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      room?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      engine.current = null;
      prevFloor.current = null;
    };
  }, []);

  // Floor swap: build the new room after the engine exists.
  useEffect(() => {
    engine.current?.loadFloor(floor, prevFloor.current);
    prevFloor.current = floor;
  }, [floor]);

  // Locked / done markers follow progress without rebuilding the room.
  useEffect(() => {
    engine.current?.room?.setStates(locked, done);
  }, [locked, done, floor]);

  const label = target ? (locked.has(target.id) ? `${target.label} (잠김)` : target.label) : null;

  return (
    <div
      ref={host}
      role="application"
      aria-label={`${floor}층 ${CASTLE_FLOORS[floor].shape}. W A S D로 걷고 방향키 좌우로 돌아요.`}
      className="relative size-full touch-none select-none overflow-hidden rounded-xl bg-black"
    >
      <div ref={vignette} aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={{ background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.92) 100%)" }} />
      <div ref={fade} aria-hidden className="pointer-events-none absolute inset-0 bg-black opacity-0" />
      {/* Compass strip */}
      <div data-hud className="pointer-events-none absolute inset-x-0 top-1.5 flex justify-center">
        <div className="rounded-full bg-black/45 px-2 py-0.5 ring-1 ring-white/25">
          <canvas ref={compass} width={300} height={26} aria-hidden className="block h-[26px] w-[min(300px,62vw)]" />
        </div>
      </div>
      <div data-hud className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white">
        {floor}F · {CASTLE_FLOORS[floor].guideName}의 층
      </div>
      {/* Minimap */}
      <canvas ref={mini} data-hud width={104} height={104} aria-hidden className="pointer-events-none absolute right-2 top-2 size-[84px] md:size-[104px]" />
      {/* Crosshair */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 ring-1 ring-black/30 transition-all" style={{ width: target ? 14 : 6, height: target ? 14 : 6 }} />
      {label && (
        <div data-hud className="absolute inset-x-0 bottom-16 flex flex-col items-center gap-1.5 px-3">
          <span className="rounded-full bg-black/65 px-3 py-1 text-sm font-semibold text-white">{label}</span>
          <Button size="lg" className="h-11 px-5 text-base font-semibold" onClick={() => act.current()}>
            {target?.kind === "guide" ? "말 걸기" : target?.kind === "mission" || target?.kind === "bonus" ? "들어가기" : "이동하기"} (E)
          </Button>
        </div>
      )}
      {speech && (
        <p data-hud role="status" className="absolute inset-x-3 bottom-2 mx-auto max-w-md rounded-xl bg-white/92 px-3 py-2 text-center text-sm font-medium text-neutral-900 shadow-lg">
          {speech}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {label ?? ""}
      </p>
      <p data-hud className="pointer-events-none absolute bottom-1.5 left-2 hidden text-[0.6875rem] text-white/80 md:block">
        W/S 앞뒤 · A/D 옆걸음 · ←/→ 돌기 · 드래그 둘러보기 · Shift 달리기 · E 상호작용 · R 정면 맞추기
      </p>
      <div data-hud className="absolute right-2 bottom-2 flex flex-col items-end gap-1.5">
        {panel && (
          <div className="flex w-52 flex-col gap-1.5 rounded-xl bg-black/75 p-2.5 text-xs text-white ring-1 ring-white/20">
            <div className="flex items-center justify-between gap-1">
              <span>시야각</span>
              <span className="flex gap-1">
                {[60, 75, 90].map((f) => (
                  <Button key={f} size="xs" variant={view.fov === f ? "default" : "outline"} aria-pressed={view.fov === f} onClick={() => change({ fov: f })}>
                    {f}°
                  </Button>
                ))}
              </span>
            </div>
            {(
              [
                ["vignette", "가장자리 어둡게(비네팅)"],
                ["headBob", "걸음 흔들림"],
                ["snapTurn", "45° 끊어 돌기"],
                ["slowWalk", "천천히 걷기"],
              ] as const
            ).map(([k, t]) => (
              <Toggle key={k} size="sm" variant="outline" pressed={view[k]} onPressedChange={(p) => change({ [k]: p })} className="justify-between bg-white/5 text-white aria-pressed:bg-white/25">
                {t}
                <span>{view[k] ? "켬" : "끔"}</span>
              </Toggle>
            ))}
            {reducedMotion && <span className="text-white/70">움직임 줄이기가 켜져 있어 걸음 흔들림은 꺼져 있어요.</span>}
          </div>
        )}
        <Button size="icon" variant="secondary" aria-label="시점 설정" aria-expanded={panel} onClick={() => setPanel((p) => !p)}>
          <SettingsIcon />
        </Button>
      </div>
      {stickUi && (
        <div aria-hidden className="pointer-events-none absolute" style={{ left: stickUi.ox - 28, top: stickUi.oy - 28 }}>
          <div className="size-14 rounded-full bg-white/15 ring-2 ring-white/40" />
          <div className="absolute size-7 rounded-full bg-white/60" style={{ left: 14 + stickUi.x, top: 14 + stickUi.y }} />
        </div>
      )}
    </div>
  );
}
