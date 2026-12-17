"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { EXIT, HALL, PILLARS, atExit, initHallWalker, pedestalInReach, pedestalSpots, stepHall } from "@/lib/game/hall";

import { buildMember, type MemberId } from "./member";
import { box } from "./world3d-view";

export type HallCard = { id: string; title: string; got: boolean; artSrc: string; gameName: string; emoji: string };

type Props = {
  name: string;
  blurb: string;
  hue: number;
  guideFile: string;
  member: MemberId;
  cards: HallCard[];
  onOpenCard: (id: string) => void;
  onExit: () => void;
};

const hsl = (h: number, s: number, l: number) => new THREE.Color().setHSL(h / 360, s / 100, l / 100);

function floorTexture(hue: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d");
  if (x) {
    for (let i = 0; i < 2; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        x.fillStyle = (i + j) % 2 ? `hsl(${hue} 30% 86%)` : `hsl(${hue} 25% 74%)`;
        x.fillRect(i * 64, j * 64, 64, 64);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(HALL.maxX - HALL.minX > 0 ? (HALL.maxX - HALL.minX) / 4 : 6, (HALL.maxZ - HALL.minZ) / 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The inside of a castle: walk and jump to a card stand and press E, or go back through the door. */
export function CastleHall({ name, blurb, hue, guideFile, member, cards, onOpenCard, onExit }: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const stick = useRef({ x: 0, y: 0 });
  const jumpQueued = useRef(false);
  const actRef = useRef<() => void>(() => {});
  const cardsRef = useRef(cards);
  const memberRef = useRef(member);
  const [near, setNear] = useState<number>(-1);
  const [stickPos, setStickPos] = useState<{ x: number; y: number } | null>(null);
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    cardsRef.current = cards;
    memberRef.current = member;
  });

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNoGl(true);
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    host.insertBefore(renderer.domElement, host.firstChild);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block";

    const scene = new THREE.Scene();
    scene.background = hsl(hue, 35, 14);
    scene.fog = new THREE.Fog(hsl(hue, 35, 14), 26, 60);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 120);

    scene.add(new THREE.HemisphereLight(0xfff2de, hsl(hue, 30, 30), 1.25));
    const key = new THREE.DirectionalLight(0xffe6bf, 1.1);
    key.position.set(6, 18, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 50 });
    scene.add(key);

    const W = HALL.maxX - HALL.minX;
    const D = HALL.maxZ - HALL.minZ;
    const cz = (HALL.maxZ + HALL.minZ) / 2;
    const stone = hsl(hue, 30, 78);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: floorTexture(hue) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = cz;
    floor.receiveShadow = true;
    scene.add(floor);

    // Walls face inward only, so the camera can sit behind the door wall without being blocked.
    const wallMat = new THREE.MeshLambertMaterial({ color: hsl(hue, 35, 72) });
    const H = 11;
    const mkWall = (w: number, x: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat);
      m.position.set(x, H / 2, z);
      m.rotation.y = ry;
      m.receiveShadow = true;
      scene.add(m);
    };
    mkWall(W, 0, HALL.minZ, 0);
    mkWall(D, HALL.minX, cz, Math.PI / 2);
    mkWall(D, HALL.maxX, cz, -Math.PI / 2);
    mkWall(W, 0, HALL.maxZ, Math.PI);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: hsl(hue, 30, 55) }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, H, cz);
    scene.add(ceil);

    // Red carpet from the door to the throne.
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, D - 3), new THREE.MeshLambertMaterial({ color: hsl((hue + 340) % 360, 70, 42) }));
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.02, cz + 0.5);
    scene.add(carpet);
    const dais = box(14, 0.5, 4, stone);
    dais.position.set(0, 0.25, HALL.minZ + 2.2);
    scene.add(dais);
    const throne = box(2.4, 3.4, 1.2, hsl(hue, 70, 48));
    throne.position.set(0, 2.2, HALL.minZ + 1.6);
    scene.add(throne);

    // Pillars with torches.
    for (const p of PILLARS) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, H, 14), new THREE.MeshLambertMaterial({ color: stone }));
      col.position.set(p.x, H / 2, p.z);
      col.castShadow = true;
      scene.add(col);
      const cap = box(2.6, 0.5, 2.6, hsl(hue, 40, 62));
      cap.position.set(p.x, 0.25, p.z);
      scene.add(cap);
    }
    const flames: THREE.Mesh[] = [];
    for (const z of [-8, 4]) {
      for (const sx of [-1, 1]) {
        const x = sx * (HALL.maxX - 0.4);
        const bracket = box(0.3, 0.9, 0.3, 0x4a3a2a);
        bracket.position.set(x, 4.2, z);
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
        flame.position.set(x - sx * 0.1, 4.9, z);
        scene.add(bracket, flame);
        flames.push(flame);
        const light = new THREE.PointLight(0xffb15c, 90, 20, 1.6);
        light.position.set(x - sx * 1.2, 4.8, z);
        scene.add(light);
      }
    }
    // Banners and lit windows.
    for (const sx of [-1, 1]) {
      for (const z of [-11, -3, 5, 11]) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.4), new THREE.MeshBasicMaterial({ color: hsl((hue + 40) % 360, 80, 82) }));
        win.position.set(sx * (HALL.maxX - 0.05), 6.2, z);
        win.rotation.y = -sx * (Math.PI / 2);
        scene.add(win);
      }
    }
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), new THREE.MeshLambertMaterial({ color: hsl(hue, 75, 45), side: THREE.DoubleSide }));
    banner.position.set(0, 6.5, HALL.minZ + 0.05);
    scene.add(banner);

    // Door arch at the south wall.
    const door = box(4, 6.2, 0.4, 0x4a2f22);
    door.position.set(EXIT.x, 3.1, HALL.maxZ - 0.3);
    scene.add(door);
    const doorGlow = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    doorGlow.rotation.x = -Math.PI / 2;
    doorGlow.position.set(EXIT.x, 0.06, EXIT.z - 0.4);
    scene.add(doorGlow);

    // Card stands: a stone plinth, a glowing ring and a card that floats and turns.
    const spots = pedestalSpots(cardsRef.current.length);
    const loader = new THREE.TextureLoader();
    const cardMeshes = cardsRef.current.map((c, i) => {
      const sp = spots[i];
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 1.4, 16), new THREE.MeshLambertMaterial({ color: stone }));
      plinth.position.set(sp.x, 0.7, sp.z);
      plinth.castShadow = true;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.4, 32), new THREE.MeshBasicMaterial({ color: c.got ? 0x7be08a : 0xffe27a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sp.x, 0.07, sp.z);
      const tex = loader.load(c.got ? c.artSrc : "/game/tarot/back.webp");
      tex.colorSpace = THREE.SRGBColorSpace;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.9), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      scene.add(plinth, ring, card);
      return { card, ring, sp, shown: c.got };
    });

    // The guide stands by the throne.
    const guideCanvas = document.createElement("canvas");
    guideCanvas.width = 192;
    guideCanvas.height = 192;
    const guideTex = new THREE.CanvasTexture(guideCanvas);
    guideTex.colorSpace = THREE.SRGBColorSpace;
    const gimg = new Image();
    gimg.onload = () => {
      const x = guideCanvas.getContext("2d");
      if (!x) return;
      x.save();
      x.beginPath();
      x.arc(96, 96, 88, 0, Math.PI * 2);
      x.clip();
      x.fillStyle = "#fff4dc";
      x.fillRect(0, 0, 192, 192);
      x.drawImage(gimg, 0, 4, 192, (gimg.height / gimg.width) * 192);
      x.restore();
      x.lineWidth = 8;
      x.strokeStyle = "#e0b04a";
      x.beginPath();
      x.arc(96, 96, 88, 0, Math.PI * 2);
      x.stroke();
      guideTex.needsUpdate = true;
    };
    gimg.src = `/game/guides/${guideFile}.webp`;
    const guide = new THREE.Sprite(new THREE.SpriteMaterial({ map: guideTex, transparent: true }));
    guide.scale.set(3.4, 3.4, 1);
    guide.position.set(0, 3.2, HALL.minZ + 4.4);
    scene.add(guide);

    const sheep = buildMember(memberRef.current);
    scene.add(sheep.group);

    let walker = initHallWalker();
    sheep.group.rotation.y = Math.PI;
    let yaw = 0;
    let pitch = 0.5;
    const dist = 10;
    const keys = new Set<string>();
    let dragId: number | null = null;
    let lx = 0;
    let ly = 0;
    let nearIdx = -1;

    const resize = () => {
      const r = host.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(1, r.height);
      camera.fov = camera.aspect < 0.8 ? 72 : 60;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const el = renderer.domElement;
    const down = (e: PointerEvent) => {
      host.focus({ preventScroll: true });
      dragId = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      yaw -= (e.clientX - lx) * 0.006;
      pitch = Math.min(1.15, Math.max(0.2, pitch + (e.clientY - ly) * 0.005));
      lx = e.clientX;
      ly = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (dragId === e.pointerId) dragId = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    actRef.current = () => {
      if (nearIdx >= 0) onOpenCard(cardsRef.current[nearIdx].id);
      else if (atExit(walker)) onExit();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "e" || k === "enter") {
        e.preventDefault();
        actRef.current();
        return;
      }
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    host.addEventListener("keydown", onKeyDown);
    host.addEventListener("keyup", onKeyUp);
    host.focus({ preventScroll: true });

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const solids = spots;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      let upIn = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      let right = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      upIn += -stick.current.y;
      right += stick.current.x;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      const jump = jumpQueued.current || keys.has(" ");
      jumpQueued.current = false;
      walker = stepHall(walker, { mx: fx * upIn + rx * right, mz: fz * upIn + rz * right, jump }, dt, solids);

      sheep.group.position.set(walker.x, walker.y, walker.z);
      sheep.setMember(memberRef.current);
      if (right > 0.2) sheep.setFlip(1);
      else if (right < -0.2) sheep.setFlip(-1);
      sheep.setDrop(walker.y);
      let dy = walker.yaw - sheep.group.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      if (walker.moving) sheep.group.rotation.y += dy * Math.min(1, dt * 14);
      const swing = walker.moving && walker.grounded ? Math.sin(t * 14) * 0.7 : walker.grounded ? 0 : 0.5;
      sheep.legs.forEach((l, i) => (l.rotation.x = i % 3 === 0 ? swing : -swing));
      const stretch = walker.grounded ? 1 : 1.12;
      sheep.body.scale.set(2 - stretch, stretch, 2 - stretch);
      sheep.body.position.y = walker.moving && walker.grounded ? Math.abs(Math.sin(t * 14)) * 0.1 : 0;

      const tx = walker.x;
      const ty = walker.y + 1.7;
      const tz = walker.z;
      let cx = tx + Math.sin(yaw) * Math.cos(pitch) * dist;
      let cy = ty + Math.sin(pitch) * dist;
      let cz2 = tz + Math.cos(yaw) * Math.cos(pitch) * dist;
      cx = Math.min(HALL.maxX - 0.6, Math.max(HALL.minX + 0.6, cx));
      cz2 = Math.min(HALL.maxZ + 8, Math.max(HALL.minZ + 0.6, cz2));
      cy = Math.min(H - 0.8, cy);
      camera.position.lerp(new THREE.Vector3(cx, cy, cz2), Math.min(1, dt * 12));
      camera.lookAt(tx, ty, tz);

      cardMeshes.forEach((m, i) => {
        const gotNow = cardsRef.current[i]?.got ?? false;
        if (gotNow !== m.shown) {
          m.shown = gotNow;
          const nt = loader.load(gotNow ? cardsRef.current[i].artSrc : "/game/tarot/back.webp");
          nt.colorSpace = THREE.SRGBColorSpace;
          (m.card.material as THREE.MeshBasicMaterial).map = nt;
          (m.card.material as THREE.MeshBasicMaterial).needsUpdate = true;
          (m.ring.material as THREE.MeshBasicMaterial).color.set(gotNow ? 0x7be08a : 0xffe27a);
        }
        m.card.position.set(m.sp.x, 3 + Math.sin(t * 2 + i) * 0.25, m.sp.z);
        m.card.rotation.y = t * 1.2 + i;
        const s = 1 + Math.sin(t * 3 + i) * 0.06;
        m.ring.scale.set(s, s, s);
      });
      flames.forEach((f, i) => f.scale.setScalar(0.9 + Math.sin(t * 9 + i * 2) * 0.12));
      guide.position.y = 3.2 + Math.abs(Math.sin(t * 2)) * 0.25;
      const idx = pedestalInReach(walker, spots);
      if (idx !== nearIdx) {
        nearIdx = idx;
        setNear(idx);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      host.removeEventListener("keydown", onKeyDown);
      host.removeEventListener("keyup", onKeyUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh || (o as THREE.Sprite).isSprite) {
          m.geometry?.dispose();
          const mat = m.material as THREE.Material | THREE.Material[];
          (Array.isArray(mat) ? mat : [mat]).forEach((x) => x?.dispose());
        }
      });
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
    // The room is built once; card state flows through cardsRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stickMove(e: React.PointerEvent<HTMLDivElement>) {
    const box2 = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (box2.left + box2.width / 2)) / (box2.width / 2);
    const dy = (e.clientY - (box2.top + box2.height / 2)) / (box2.height / 2);
    const len = Math.hypot(dx, dy);
    const k = len > 1 ? 1 / len : 1;
    stick.current = { x: dx * k, y: dy * k };
    setStickPos({ x: dx * k, y: dy * k });
  }

  const nearCard = near >= 0 ? cards[near] : null;

  return (
    <div
      ref={mount}
      tabIndex={0}
      role="application"
      aria-label={`${name} 안. WASD나 방향키로 걷고 Space로 점프해요. 카드 자리에서 E나 Enter로 카드를 열고, 문 앞에서 E로 나가요`}
      className="relative size-full overflow-hidden rounded-2xl bg-neutral-900 outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      {noGl && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-y-auto bg-linear-to-b from-violet-200 to-amber-100 p-4">
          <p className="text-center text-sm font-semibold text-village-plum">이 기기에서는 성 안을 3D로 열 수 없어요. 카드는 버튼으로 열어요.</p>
          {cards.map((c) => (
            <button key={c.id} type="button" onClick={() => onOpenCard(c.id)} className="h-11 w-full max-w-xs rounded-full bg-white/90 text-sm font-bold text-village-plum shadow">
              {c.got ? "✅ " : c.emoji + " "}
              {c.title}
            </button>
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex flex-col items-center gap-1">
        <div className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-village-plum shadow">
          🏰 {name} · {blurb}
        </div>
        <div className="rounded-full bg-black/40 px-3 py-1 text-[11px] text-white">카드가 놓인 자리에 서서 열어요</div>
      </div>

      <button
        type="button"
        onClick={onExit}
        className="absolute top-2 left-2 z-10 h-9 rounded-full bg-white/90 px-3 text-xs font-bold text-village-plum shadow"
      >
        ← 들판으로
      </button>

      {nearCard && (
        <button
          type="button"
          onClick={() => actRef.current()}
          className="absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full bg-village-gold px-5 py-2.5 text-sm font-bold whitespace-nowrap text-neutral-900 shadow-lg md:bottom-14"
        >
          {nearCard.emoji} {nearCard.title} {nearCard.got ? "풀이 보기" : `· ${nearCard.gameName}`} (E)
        </button>
      )}

      <div className="pointer-events-none absolute bottom-2 left-3 z-10 hidden rounded-full bg-black/40 px-3 py-1 text-[11px] text-white md:block">
        WASD·방향키 걷기 · Space 점프 · 마우스 끌기 둘러보기 · 문 앞에서 E 나가기
      </div>

      <div
        className="absolute bottom-4 left-4 z-10 size-28 touch-none rounded-full bg-white/35 ring-2 ring-white/60 md:hidden"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stickMove(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) stickMove(e);
        }}
        onPointerUp={() => {
          stick.current = { x: 0, y: 0 };
          setStickPos(null);
        }}
        onPointerCancel={() => {
          stick.current = { x: 0, y: 0 };
          setStickPos(null);
        }}
      >
        <div
          className="absolute top-1/2 left-1/2 size-12 rounded-full bg-white/90 shadow"
          style={{ transform: `translate(calc(-50% + ${(stickPos?.x ?? 0) * 32}px), calc(-50% + ${(stickPos?.y ?? 0) * 32}px))` }}
        />
      </div>
      <button
        type="button"
        aria-label="점프"
        onPointerDown={(e) => {
          e.preventDefault();
          jumpQueued.current = true;
        }}
        className="absolute right-4 bottom-4 z-10 size-16 touch-none rounded-full bg-white/90 text-sm font-bold text-village-plum shadow-lg active:scale-95 md:hidden"
      >
        점프
      </button>
    </div>
  );
}
