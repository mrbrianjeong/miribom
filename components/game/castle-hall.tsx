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
    scene.background = hsl(hue, 30, 20);
    scene.fog = new THREE.Fog(hsl(hue, 30, 20), 30, 70);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 120);

    scene.add(new THREE.HemisphereLight(0xfff6e6, hsl(hue, 25, 34), 0.95));
    const key = new THREE.DirectionalLight(0xfff0d0, 0.65);
    key.position.set(6, 18, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 50 });
    scene.add(key);

    const W = HALL.maxX - HALL.minX;
    const D = HALL.maxZ - HALL.minZ;
    const cz = (HALL.maxZ + HALL.minZ) / 2;
    const H = 11;
    const stone = hsl(hue, 22, 82);
    const gold = 0xe0b04a;
    const goldMat = new THREE.MeshLambertMaterial({ color: gold, emissive: 0x4a3510 });
    const glowTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      if (x) {
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.35, "rgba(255,255,255,0.45)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      }
      return new THREE.CanvasTexture(c);
    })();

    // Floor: marble checker.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: floorTexture(hue) }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = cz;
    floor.receiveShadow = true;
    scene.add(floor);

    // Walls face inward only, so the camera can sit behind the door wall without being blocked.
    const wallTex = (() => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const x = c.getContext("2d");
      if (x) {
        x.fillStyle = `hsl(${hue} 28% 76%)`;
        x.fillRect(0, 0, 256, 256);
        x.strokeStyle = `hsl(${hue} 22% 64%)`;
        x.lineWidth = 3;
        for (let r = 0; r < 4; r += 1) {
          x.beginPath();
          x.moveTo(0, r * 64);
          x.lineTo(256, r * 64);
          x.stroke();
          for (let k = 0; k < 4; k += 1) {
            const off = r % 2 ? 32 : 0;
            x.beginPath();
            x.moveTo(((k * 64 + off) % 256), r * 64);
            x.lineTo(((k * 64 + off) % 256), r * 64 + 64);
            x.stroke();
          }
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const mkWall = (w: number, x: number, z: number, ry: number) => {
      const tex = wallTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(w / 8, H / 8);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), new THREE.MeshLambertMaterial({ map: tex }));
      m.position.set(x, H / 2, z);
      m.rotation.y = ry;
      m.receiveShadow = true;
      scene.add(m);
      // wainscot and gold trim
      const band = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), new THREE.MeshLambertMaterial({ color: hsl(hue, 30, 42) }));
      band.position.set(x + Math.sin(ry) * 0.03, 1.1, z + Math.cos(ry) * 0.03);
      band.rotation.y = ry;
      scene.add(band);
      const trim = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.3), goldMat);
      trim.position.set(x + Math.sin(ry) * 0.05, 2.35, z + Math.cos(ry) * 0.05);
      trim.rotation.y = ry;
      scene.add(trim);
    };
    mkWall(W, 0, HALL.minZ, 0);
    mkWall(D, HALL.minX, cz, Math.PI / 2);
    mkWall(D, HALL.maxX, cz, -Math.PI / 2);
    mkWall(W, 0, HALL.maxZ, Math.PI);

    // Ceiling with wooden beams and a big chandelier.
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: hsl(hue, 25, 60) }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, H, cz);
    scene.add(ceil);
    for (let z = HALL.minZ + 3; z < HALL.maxZ; z += 6) {
      const beam = box(W, 0.6, 0.8, 0x6b4a30);
      beam.position.set(0, H - 0.3, z);
      scene.add(beam);
    }
    const chandelier = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(1.8, 0.1, 8, 28);
    const ring = new THREE.Mesh(ringGeo, goldMat);
    ring.rotation.x = Math.PI / 2;
    chandelier.add(ring);
    const chain = box(0.08, 3, 0.08, 0x777777);
    chain.position.y = 1.5;
    chandelier.add(chain);
    const candleMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
    for (let i = 0; i < 8; i += 1) {
      const a2 = (i / 8) * Math.PI * 2;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 6), candleMat);
      candle.position.set(Math.cos(a2) * 1.8, 0.25, Math.sin(a2) * 1.8);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      fl.scale.set(1, 1, 1);
      fl.position.set(Math.cos(a2) * 1.8, 0.7, Math.sin(a2) * 1.8);
      chandelier.add(candle, fl);
    }
    chandelier.position.set(0, H - 3.4, cz);
    scene.add(chandelier);
    const chandLight = new THREE.PointLight(0xffe2a8, 70, 34, 1.4);
    chandLight.position.set(0, H - 3.8, cz);
    scene.add(chandLight);

    // Carpet with a gold border and a diamond pattern.
    const carpetTex = (() => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 512;
      const x = c.getContext("2d");
      if (x) {
        x.fillStyle = `hsl(${(hue + 345) % 360} 62% 38%)`;
        x.fillRect(0, 0, 128, 512);
        x.strokeStyle = "#e0b04a";
        x.lineWidth = 8;
        x.strokeRect(6, 6, 116, 500);
        x.lineWidth = 3;
        x.strokeRect(18, 18, 92, 476);
        x.fillStyle = "rgba(224,176,74,0.85)";
        for (let y = 50; y < 480; y += 64) {
          x.beginPath();
          x.moveTo(64, y - 22);
          x.lineTo(88, y);
          x.lineTo(64, y + 22);
          x.lineTo(40, y);
          x.closePath();
          x.fill();
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.4, D - 2), new THREE.MeshLambertMaterial({ map: carpetTex }));
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.02, cz + 0.2);
    scene.add(carpet);

    // Dais and throne.
    for (let i = 0; i < 3; i += 1) {
      const step = box(16 - i * 2.4, 0.4, 4.4 - i * 0.9, i % 2 ? hsl(hue, 25, 70) : stone);
      step.position.set(0, 0.2 + i * 0.4, HALL.minZ + 2.4 + i * 0.45);
      scene.add(step);
    }
    const seat = box(2.6, 1.2, 1.6, hsl(hue, 70, 40));
    seat.position.set(0, 2.2, HALL.minZ + 1.9);
    const back = box(2.8, 4.2, 0.5, hsl(hue, 70, 44));
    back.position.set(0, 3.8, HALL.minZ + 1.15);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 4), goldMat);
    crest.position.set(0, 6.5, HALL.minZ + 1.15);
    const armL = box(0.4, 1.6, 1.6, gold);
    armL.position.set(-1.5, 2.4, HALL.minZ + 1.9);
    const armR = armL.clone();
    armR.position.x = 1.5;
    scene.add(seat, back, crest, armL, armR);

    // Pillars with gold bases and capitals.
    for (const p of PILLARS) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, H, 16), new THREE.MeshLambertMaterial({ color: stone }));
      col.position.set(p.x, H / 2, p.z);
      col.castShadow = true;
      scene.add(col);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.6, 16), goldMat);
      base.position.set(p.x, 0.3, p.z);
      const capital = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.0, 0.8, 16), goldMat);
      capital.position.set(p.x, H - 0.4, p.z);
      scene.add(base, capital);
    }

    // Torches on the side walls: a warm point light each, with a soft glow sprite.
    const flames: THREE.Sprite[] = [];
    for (const z of [-8, 4]) {
      for (const sx of [-1, 1]) {
        const x = sx * (HALL.maxX - 0.4);
        const bracket = box(0.3, 1.0, 0.3, 0x4a3a2a);
        bracket.position.set(x, 4.2, z);
        scene.add(bracket);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa94d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.scale.set(2.2, 2.2, 1);
        fl.position.set(x - sx * 0.1, 5.0, z);
        scene.add(fl);
        flames.push(fl);
        const light = new THREE.PointLight(0xffb978, 28, 18, 1.6);
        light.position.set(x - sx * 1.2, 4.8, z);
        scene.add(light);
      }
    }

    // Tall stained-glass windows with light shafts falling across the floor.
    const glassTex = (hh: number) => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 160;
      const x = c.getContext("2d");
      if (x) {
        for (let r = 0; r < 8; r += 1) {
          for (let k = 0; k < 3; k += 1) {
            x.fillStyle = `hsl(${(hh + r * 28 + k * 50) % 360} 75% ${62 + ((r + k) % 2) * 8}%)`;
            x.fillRect(k * 21 + 1, r * 20 + 1, 19, 18);
          }
        }
        x.strokeStyle = "#5a4a3a";
        x.lineWidth = 3;
        x.strokeRect(1, 1, 62, 158);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const shaftMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff1c8, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const shafts: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      for (const [i, z] of [-11, -3, 5, 11].entries()) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6), new THREE.MeshBasicMaterial({ map: glassTex(hue + i * 40) }));
        win.position.set(sx * (HALL.maxX - 0.05), 6.4, z);
        win.rotation.y = -sx * (Math.PI / 2);
        scene.add(win);
        const arch = new THREE.Mesh(new THREE.CircleGeometry(1.2, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ map: glassTex(hue + 120 + i * 30) }));
        arch.position.set(sx * (HALL.maxX - 0.06), 9.4, z);
        arch.rotation.y = -sx * (Math.PI / 2);
        scene.add(arch);
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 14), shaftMat);
        shaft.position.set(sx * (HALL.maxX - 3.2), 5.2, z);
        shaft.rotation.set(0, -sx * (Math.PI / 2), -sx * 0.5);
        scene.add(shaft);
        shafts.push(shaft);
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffe6a8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(sx * (HALL.maxX - 6.5), 0.04, z);
        scene.add(patch);
      }
    }

    // Tapestries between the windows, and the big banner over the throne.
    const tapMat = new THREE.MeshLambertMaterial({ color: hsl(hue, 70, 42), side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      for (const z of [-7, 1, 8]) {
        const tp = new THREE.Mesh(new THREE.PlaneGeometry(2, 5.2), tapMat);
        tp.position.set(sx * (HALL.maxX - 0.08), 5.2, z);
        tp.rotation.y = -sx * (Math.PI / 2);
        const star = new THREE.Mesh(new THREE.CircleGeometry(0.55, 5), goldMat);
        star.position.set(sx * (HALL.maxX - 0.12), 5.6, z);
        star.rotation.y = -sx * (Math.PI / 2);
        scene.add(tp, star);
      }
    }
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), new THREE.MeshLambertMaterial({ color: hsl(hue, 70, 40), side: THREE.DoubleSide }));
    banner.position.set(0, 6.6, HALL.minZ + 0.06);
    const bannerStar = new THREE.Mesh(new THREE.CircleGeometry(1.2, 5), goldMat);
    bannerStar.position.set(0, 7.2, HALL.minZ + 0.1);
    scene.add(banner, bannerStar);

    // Door in the south wall, drawn as flat planes facing inward so the camera can sit behind it.
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x5a3a26 });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.4), doorMat);
    door.position.set(EXIT.x, 3.2, HALL.maxZ - 0.06);
    door.rotation.y = Math.PI;
    const doorTop = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24, 0, Math.PI), doorMat);
    doorTop.position.set(EXIT.x, 6.4, HALL.maxZ - 0.06);
    doorTop.rotation.y = Math.PI;
    const doorFrame = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 6.4), goldMat);
    doorFrame.position.set(0, 3.2, HALL.maxZ - 0.08);
    doorFrame.rotation.y = Math.PI;
    scene.add(door, doorTop, doorFrame);
    const doorGlow = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    doorGlow.rotation.x = -Math.PI / 2;
    doorGlow.position.set(EXIT.x, 0.06, EXIT.z - 0.4);
    scene.add(doorGlow);

    // Dust motes drifting in the light.
    const MOTES = 90;
    const motePos = new Float32Array(MOTES * 3);
    for (let i = 0; i < MOTES; i += 1) motePos.set([(Math.random() - 0.5) * W, 1 + Math.random() * 8, HALL.minZ + Math.random() * D], i * 3);
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xfff2c8, size: 0.28, map: glowTex, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    motes.frustumCulled = false;
    scene.add(motes);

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
    let placed = false;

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
      sheep.animate(dt, { speed: walker.moving && walker.grounded ? 1 : 0, air: !walker.grounded, accessory: walker.grounded ? "none" : "umbrella" });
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
      if (!placed) {
        camera.position.set(cx, cy, cz2);
        placed = true;
      } else camera.position.lerp(new THREE.Vector3(cx, cy, cz2), Math.min(1, dt * 12));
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
      flames.forEach((f, i) => f.scale.setScalar(2.2 + Math.sin(t * 9 + i * 2) * 0.25));
      chandelier.rotation.y = t * 0.15;
      shaftMat.opacity = 0.14 + Math.sin(t * 0.8) * 0.03;
      const mp = moteGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < MOTES; i += 1) {
        let my = mp.getY(i) + Math.sin(t + i) * dt * 0.15 - dt * 0.08;
        if (my < 0.6) my = 9;
        mp.setXYZ(i, mp.getX(i) + Math.cos(t * 0.5 + i) * dt * 0.2, my, mp.getZ(i));
      }
      mp.needsUpdate = true;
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
