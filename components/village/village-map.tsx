"use client";

import { LockIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { GUIDES } from "./guides";
import { Petals, PaperBoats, PaperPlane, Twinkles } from "./map-motion";
import { type Circle, type Point, WALK_BOUNDS, WORLD, cameraLeft, clampTo, doorWithin, resolveTarget, screenToWorld, stepToward, walkSeconds } from "./move";
import { BUILDINGS, type BuildingId, SOMI } from "./village-data";
import type { BuildingStatus } from "./village-scene";

/**
 * Pin centres in % of the town picture. Each one sits on the picture's own English
 * caption so the Korean pin covers it.
 */
export const PIN: Record<BuildingId, { x: number; y: number }> = {
  library: { x: 38.9, y: 43.3 },
  observatory: { x: 59.2, y: 21.3 },
  home: { x: 33.2, y: 19.9 },
  shop: { x: 69.7, y: 16.7 },
  atelier: { x: 78.6, y: 45.1 },
  cafe: { x: 17.8, y: 59.3 },
};

/** Flat captions that cover the remaining English labels. */
export const PLACES = [
  { label: "중앙 광장", x: 53.5, y: 51.8 },
  { label: "항구", x: 93.3, y: 65.2 },
  { label: "종이비행기", x: 93, y: 18 },
];

const PLAZA: Point = { x: WORLD.width * 0.5, y: WORLD.height * 0.82 };
const SPEED = 340;
const MIN_TRAVEL_MS = 900;
/** Radius of the no-walk zone around each building, and how far in front of it the door is (picture px). */
const BLOCK_R = 55;
const DOOR_DY = 78;
const NEAR_DOOR = 130;
const KEY_STEP = 70;

const toWorld = (id: BuildingId): Point => ({ x: (PIN[id].x / 100) * WORLD.width, y: (PIN[id].y / 100) * WORLD.height });
const OBSTACLES: Circle[] = BUILDINGS.map((b) => ({ ...toWorld(b.id), r: BLOCK_R }));
const DOORS = BUILDINGS.map((b) => {
  const c = toWorld(b.id);
  return { id: b.id, door: clampTo({ x: c.x, y: c.y + DOOR_DY }, WALK_BOUNDS) };
});
const pos2css = (p: Point) => ({ left: `${(p.x / WORLD.width) * 100}%`, top: `${(p.y / WORLD.height) * 100}%` });

/** Mini scene shown on the way to each building (frames cut from the movement sheet). */
const TRAVEL: Record<BuildingId, { file: string; frames: number; caption: string }> = {
  library: { file: "walk", frames: 3, caption: "광장을 가로질러 가요" },
  cafe: { file: "ladder", frames: 3, caption: "사다리를 올라가요" },
  observatory: { file: "stairs", frames: 3, caption: "계단을 올라가요" },
  shop: { file: "elevator", frames: 3, caption: "유리 엘리베이터를 타요" },
  atelier: { file: "boat", frames: 4, caption: "배를 타고 건너가요" },
  home: { file: "plane", frames: 3, caption: "종이비행기를 타고 날아가요" },
};

type VillageMapProps = {
  /** Title plate over the picture's own logo. */
  title: string;
  badge: string;
  status: Record<BuildingId, BuildingStatus>;
  somiLine: string;
  hint: BuildingId | null;
  onSelect: (id: BuildingId) => void;
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The town as an illustration with a little walker. Tap the ground and the walker goes there,
 * tap a building and it walks to the door first, then the room opens. On a phone the picture is
 * taller than it is wide, so the camera follows the walker.
 */
export function VillageMap({ title, badge, status, somiLine, hint, onSelect }: VillageMapProps) {
  const frame = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const walker = useRef<HTMLSpanElement>(null);
  const pos = useRef<Point>(PLAZA);
  const target = useRef<Point>(PLAZA);
  const pending = useRef<BuildingId | null>(null);
  const camera = useRef(0);
  const raf = useRef(0);
  const last = useRef(0);
  const facing = useRef(false);
  const metrics = useRef({ scale: 1, view: 0 });
  const onSelectRef = useRef(onSelect);
  const dragging = useRef(false);
  const [walking, setWalking] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);
  const [travel, setTravel] = useState<{ id: BuildingId; ms: number } | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  const draw = useCallback(() => {
    const w = walker.current;
    if (w) {
      const css = pos2css(pos.current);
      w.style.left = css.left;
      w.style.top = css.top;
    }
    if (world.current) world.current.style.transform = `translate3d(${-camera.current}px,0,0)`;
  }, []);

  const measure = useCallback(() => {
    const f = frame.current;
    if (!f) return;
    metrics.current = { scale: f.clientHeight / WORLD.height, view: f.clientWidth };
    camera.current = cameraLeft(pos.current.x, metrics.current.scale, metrics.current.view);
    draw();
  }, [draw]);

  useEffect(() => {
    measure();
    const f = frame.current;
    if (!f || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(f);
    return () => ro.disconnect();
  }, [measure]);

  const finish = useCallback(() => {
    setWalking(false);
    setTravel(null);
    const id = pending.current;
    pending.current = null;
    if (id) onSelectRef.current(id);
  }, []);

  const tickRef = useRef<(now: number) => void>(() => {});
  const frameLoop = useCallback((now: number) => tickRef.current(now), []);
  const tick = useCallback(
    (now: number) => {
      const dt = Math.min(0.05, (now - last.current) / 1000 || 0.016);
      last.current = now;
      const before = pos.current;
      const step = stepToward(before, target.current, dt, WALK_BOUNDS, OBSTACLES, SPEED);
      pos.current = step.pos;
      if (step.facing !== 0 && (step.facing < 0) !== facing.current) {
        facing.current = step.facing < 0;
        setFacingLeft(facing.current);
      }
      const { scale, view } = metrics.current;
      const goal = cameraLeft(pos.current.x, scale, view);
      camera.current += (goal - camera.current) * Math.min(1, dt * 8);
      if (Math.abs(goal - camera.current) < 0.3) camera.current = goal;
      draw();
      const stuck = !step.arrived && Math.hypot(step.pos.x - before.x, step.pos.y - before.y) < 0.05;
      if (step.arrived || stuck) {
        raf.current = 0;
        finish();
        return;
      }
      raf.current = requestAnimationFrame(frameLoop);
    },
    [draw, finish, frameLoop],
  );

  useEffect(() => {
    tickRef.current = tick;
  });

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    },
    [],
  );

  /** Start (or redirect) a walk. `building` opens its room on arrival. */
  const walkTo = useCallback(
    (to: Point, building: BuildingId | null) => {
      pending.current = building;
      target.current = to;
      if (reducedMotion()) {
        pos.current = to;
        camera.current = cameraLeft(to.x, metrics.current.scale, metrics.current.view);
        draw();
        finish();
        return;
      }
      const ms = Math.max(MIN_TRAVEL_MS, walkSeconds(pos.current, to, SPEED) * 1000);
      setTravel(building ? { id: building, ms } : null);
      setWalking(true);
      if (!raf.current) {
        last.current = performance.now();
        raf.current = requestAnimationFrame(frameLoop);
      }
    },
    [draw, finish, frameLoop],
  );

  const go = (id: BuildingId) => walkTo(DOORS.find((d) => d.id === id)!.door, id);

  const walkToScreen = (clientX: number, clientY: number) => {
    const f = frame.current;
    if (!f) return;
    const box = f.getBoundingClientRect();
    const p = screenToWorld(clientX, clientY, box, camera.current, metrics.current.scale);
    walkTo(resolveTarget(p, WALK_BOUNDS, OBSTACLES), null);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    dragging.current = true;
    walkToScreen(e.clientX, e.clientY);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    // Dragging steers the walker, but never opens a room by accident.
    pending.current = null;
    target.current = resolveTarget(screenToWorld(e.clientX, e.clientY, frame.current!.getBoundingClientRect(), camera.current, metrics.current.scale), WALK_BOUNDS, OBSTACLES);
  };
  const stopDrag = () => {
    dragging.current = false;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const dir: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (dir[e.key]) {
      e.preventDefault();
      const [dx, dy] = dir[e.key];
      walkTo(resolveTarget({ x: pos.current.x + dx * KEY_STEP, y: pos.current.y + dy * KEY_STEP }, WALK_BOUNDS, OBSTACLES), null);
    } else if (e.key === "Enter" || e.key === " ") {
      const near = doorWithin(pos.current, DOORS, NEAR_DOOR);
      if (near) {
        e.preventDefault();
        go(near.id);
      }
    }
  };

  return (
    <section aria-label="미리봄 마을" className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex min-h-0 flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div
          ref={frame}
          tabIndex={0}
          aria-label="마을 지도. 화면을 눌러 걷고, 방향키로 움직이고, 건물 앞에서 Enter를 누르면 들어갑니다"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          onPointerLeave={stopDrag}
          onKeyDown={onKeyDown}
          className="relative touch-pan-y overflow-hidden rounded-3xl ring-1 ring-foreground/10 outline-none select-none focus-visible:ring-4 focus-visible:ring-ring max-md:size-full md:aspect-[1600/675] md:w-[min(100cqw,calc(100cqh*1600/675))]"
        >
          {/* Title: only a screen-reader heading on a phone; on a wide screen a plate over the picture's own logo. */}
          <div className="pointer-events-none z-30 flex flex-col gap-1 rounded-2xl bg-white/90 px-3 py-2 shadow-md ring-2 ring-village-gold/80 max-md:sr-only md:absolute md:top-3 md:left-3 md:min-h-[34%] md:min-w-[22%] md:max-w-[78%]">
            <span className="w-fit rounded-full bg-village-plum px-2 py-0.5 text-[10px] font-semibold text-white">{badge}</span>
            <h1 className="font-heading text-lg font-semibold tracking-tight text-balance text-neutral-900 md:text-xl">{title}</h1>
            <p className="text-xs text-neutral-600">건물을 누르거나 땅을 눌러 걸어 보세요</p>
          </div>

        <div ref={world} className="absolute top-0 left-0 h-full aspect-[1600/675] will-change-transform">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/game/scenes/town.webp"
            alt="벚꽃이 핀 언덕 위의 미리봄 마을. 도서관, 전망대, 공방, 카페 같은 건물이 보여요."
            draggable={false}
            className="block size-full select-none"
          />

          {/* Covers the picture's own English logo on a phone, where the title sits above the picture. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-[2.5%] left-[1.5%] flex h-[30%] w-[22%] items-center justify-center rounded-2xl bg-white/90 ring-2 ring-village-gold/80 md:hidden"
          >
            <span className="font-brand text-[clamp(14px,3.2vw,22px)] leading-none text-village-plum">미리BOM</span>
          </span>

          <Petals />
          <Twinkles />
          <PaperPlane />
          <PaperBoats />

          {GUIDES.filter((g) => g.building !== "plaza" && g.building !== "home").map((g) => {
            const pin = PIN[g.building as BuildingId];
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={g.id}
                src={g.src}
                alt=""
                aria-hidden
                draggable={false}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className="pointer-events-none absolute z-[4] size-8 -translate-x-1/2 -translate-y-[165%] rounded-full bg-white object-cover object-top shadow ring-2 ring-village-gold motion-safe:animate-[village-float_2.2s_ease-in-out_infinite] max-md:-translate-y-[190%]"
              />
            );
          })}

          {PLACES.map((p) => (
            <span
              key={p.label}
              aria-hidden
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className="pointer-events-none absolute min-w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-center text-[11px] font-medium whitespace-nowrap text-neutral-700 shadow"
            >
              {p.label}
            </span>
          ))}

          {BUILDINGS.map((b) => {
            const st = status[b.id];
            const done = st.collected === st.total;
            const label = st.locked
              ? `${b.name}, 카드 ${b.unlockCards}장을 모으면 열려요`
              : `${b.name}, ${b.topic}, 카드 ${st.collected}/${st.total}`;
            return (
              <button
                key={b.id}
                type="button"
                aria-label={label}
                onClick={() => go(b.id)}
                style={{ left: `${PIN[b.id].x}%`, top: `${PIN[b.id].y}%` }}
                className={cn(
                  "absolute z-[5] flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1.5 rounded-full bg-white/95 text-xs font-semibold text-neutral-800 shadow-md ring-2 ring-village-gold outline-none md:min-h-10 md:px-2.5 md:py-1",
                  "transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring motion-reduce:transition-none",
                  hint === b.id ? "motion-safe:animate-[village-pulse-ring_1.6s_ease-out_infinite]" : "motion-safe:animate-[village-float_3s_ease-in-out_infinite]",
                  st.locked && "opacity-80",
                )}
              >
                {st.locked ? <LockIcon aria-hidden className="size-3.5" /> : hint === b.id ? <SparklesIcon aria-hidden className="size-3.5 text-primary" /> : null}
                <span className="absolute top-full left-1/2 mt-0.5 -translate-x-1/2 rounded-md bg-white/95 px-1 text-[10px]/4 font-semibold whitespace-nowrap shadow-sm md:static md:mt-0 md:translate-x-0 md:bg-transparent md:px-0 md:text-xs md:shadow-none">
                  {b.name}
                </span>
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", done ? "bg-primary text-primary-foreground" : "bg-neutral-100 text-neutral-600")}>
                  {st.collected}/{st.total}
                </span>
              </button>
            );
          })}

          <span
            ref={walker}
            aria-hidden
            style={pos2css(PLAZA)}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
          >
            <span className={cn("block", walking && "motion-safe:animate-[village-hop_0.3s_ease-in-out_infinite]")}>
              <span
                style={{ backgroundImage: "url(/game/guides/walk.webp)", backgroundSize: "300% 100%", transform: facingLeft ? "scaleX(-1)" : undefined }}
                className={cn(
                  "block h-[66px] w-[42px] rounded-2xl bg-white bg-no-repeat shadow-md ring-2 ring-village-gold",
                  walking && "motion-safe:animate-[village-walk_0.45s_steps(3,jump-none)_infinite]",
                )}
              />
            </span>
          </span>
        </div>

        {travel && (
          <div role="status" className="pointer-events-none absolute top-1/2 left-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 motion-safe:animate-[village-pop_0.25s_ease-out]">
            <span
              aria-hidden
              style={{
                backgroundImage: `url(/game/travel/${TRAVEL[travel.id].file}.webp)`,
                backgroundSize: `${TRAVEL[travel.id].frames * 100}% 100%`,
                animation: `village-walk ${travel.ms}ms steps(${TRAVEL[travel.id].frames}, jump-none) forwards`,
              }}
              className="block h-[118px] w-[170px] rounded-2xl bg-white bg-no-repeat shadow-lg ring-2 ring-village-gold"
            />
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-neutral-800 shadow ring-1 ring-village-gold/70">{TRAVEL[travel.id].caption}</span>
          </div>
        )}

      <div className="pointer-events-none absolute right-2 bottom-2 left-2 z-30 flex items-center gap-2 rounded-2xl bg-white/90 p-1.5 pr-3 shadow-md ring-2 ring-village-gold/80 md:left-auto md:right-3 md:bottom-3 md:max-w-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SOMI.src} alt={SOMI.alt} draggable={false} className="size-9 shrink-0" />
        <p aria-live="polite" className="text-xs/snug text-neutral-800">
          <span className="mr-1 font-semibold">{SOMI.name}</span>
          {somiLine}
        </p>
      </div>
        </div>
      </div>

      {/* Phone only: every building as a big button, so none depends on where the picture is scrolled. Screen readers use the pins above, so this copy is hidden from them. */}
      <ul aria-hidden className="grid shrink-0 grid-cols-6 gap-1 md:hidden">
        {BUILDINGS.map((b) => {
          const st = status[b.id];
          return (
            <li key={b.id}>
              <button
                type="button"
                onClick={() => go(b.id)}
                tabIndex={-1}
                className="flex min-h-12 w-full flex-col items-center justify-center gap-0 rounded-xl bg-white/90 px-0.5 py-1 text-[0.625rem] font-semibold text-neutral-800 shadow-sm ring-1 ring-village-gold/70 outline-none focus-visible:ring-4 focus-visible:ring-ring"
              >
                <span className="flex items-center gap-1 text-center leading-tight">
                  {st.locked && <LockIcon aria-hidden className="size-3" />}
                  {b.name}
                </span>
                <span className="text-[0.5625rem] font-normal text-neutral-500">
                  {st.collected}/{st.total}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
