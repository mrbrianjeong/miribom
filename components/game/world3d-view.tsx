"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { PuppetView } from "./puppet-view";
import { buildMember, MEMBER_IDS, MEMBER_NAMES, type MemberId } from "./member";
import {
  BRIDGES,
  BRIDGE_DECK_Y,
  CASTLES,
  HOUSES,
  TREES,
  WATER_LEVEL,
  WORLD_HALF,
  castleAtGate,
  castlesByDistance,
  gateOf,
  groundHeight,
  ROCKS,
  standingHeight,
  initWalker,
  onBridge,
  pathDistance,
  stepWalker,
  terrainHeight,
  type Castle,
} from "@/lib/game/world3d";

type Props = {
  /** While true (inside a castle) the field keeps its place but stops moving and drawing. */
  paused?: boolean;
  /** The member you walk as. null opens the picker. */
  member: MemberId | null;
  onMemberChange: (id: MemberId) => void;
  visited: ReadonlySet<string>;
  onEnter: (castleId: string) => void;
  /** Replaces a castle's display name (the journey reuses the five castles as its stops). */
  names?: Readonly<Record<string, string>>;
};

const hsl = (h: number, s: number, l: number) => new THREE.Color().setHSL(h / 360, s / 100, l / 100);

function buildTerrain(): THREE.Mesh {
  const size = WORLD_HALF * 2 + 40;
  const seg = 160;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    const n = Math.sin(x * 0.31) * Math.cos(z * 0.27) * 0.04 + Math.sin(x * 0.9 + z * 0.7) * 0.015;
    const pd = pathDistance(x, z);
    if (h > WATER_LEVEL + 0.4 && h < 8 && pd < 2.4) c.setRGB(0.86 + n, 0.74 + n, 0.52 + n);
    else if (h > WATER_LEVEL + 0.4 && h < 8 && pd < 3.4) c.setRGB(0.66 + n, 0.74 + n, 0.38);
    else if (h < WATER_LEVEL + 0.15) c.setRGB(0.76, 0.7, 0.5);
    else if (h < WATER_LEVEL + 0.4) c.setRGB(0.88, 0.82, 0.58);
    else if (h > 8) c.setRGB(0.62 + n, 0.66 + n, 0.6);
    else c.setHSL(0.27 + n, 0.5, 0.52 + Math.min(0.12, Math.max(-0.06, (h - 1) * 0.02)));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  return mesh;
}

function buildTrees(): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.CylinderGeometry(0.25, 0.35, 1.8, 6);
  const crownA = new THREE.ConeGeometry(1.7, 2.8, 7);
  const crownB = new THREE.SphereGeometry(1.6, 8, 6);
  const mTrunk = new THREE.MeshLambertMaterial({ color: 0x8a5a33 });
  const mPine = new THREE.MeshLambertMaterial({ color: 0x3f9a58 });
  const mBlossom = new THREE.MeshLambertMaterial({ color: 0xffb7d2 });
  const mRound = new THREE.MeshLambertMaterial({ color: 0x6cc36a });
  const trunks = new THREE.InstancedMesh(trunk, mTrunk, TREES.length);
  const pines = new THREE.InstancedMesh(crownA, mPine, TREES.length);
  const rounds = new THREE.InstancedMesh(crownB, mRound, TREES.length);
  const blossoms = new THREE.InstancedMesh(crownB, mBlossom, TREES.length);
  const m = new THREE.Matrix4();
  let np = 0;
  let nr = 0;
  let nb = 0;
  TREES.forEach((t, i) => {
    const y = terrainHeight(t.x, t.z);
    const s = 0.8 + ((i * 37) % 10) / 16;
    m.compose(new THREE.Vector3(t.x, y + 0.9 * s, t.z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    trunks.setMatrixAt(i, m);
    const kind = i % 4;
    const top = new THREE.Vector3(t.x, y + (kind === 0 || kind === 1 ? 3.1 : 2.8) * s, t.z);
    m.compose(top, new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    if (kind < 2) pines.setMatrixAt(np++, m);
    else if (kind === 2) rounds.setMatrixAt(nr++, m);
    else blossoms.setMatrixAt(nb++, m);
  });
  pines.count = np;
  rounds.count = nr;
  blossoms.count = nb;
  for (const mesh of [trunks, pines, rounds, blossoms]) {
    mesh.castShadow = true;
    g.add(mesh);
  }
  return g;
}

export function box(w: number, h: number, d: number, color: THREE.ColorRepresentation) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildHouse(x: number, z: number, i: number): THREE.Group {
  const g = new THREE.Group();
  const wall = hsl([30, 45, 190, 330, 100][i % 5], 55, 85);
  const body = box(5, 3.2, 4.4, wall);
  body.position.y = 1.6;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.4, 4), new THREE.MeshLambertMaterial({ color: hsl([5, 15, 215, 350, 25][i % 5], 60, 55) }));
  roof.position.y = 4.4;
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.9;
  roof.castShadow = true;
  const door = box(1, 1.8, 0.2, 0x7a4a2a);
  door.position.set(0, 0.9, 2.25);
  const win = box(1, 0.9, 0.2, 0xcdeeff);
  win.position.set(1.6, 1.9, 2.25);
  g.add(body, roof, door, win);
  g.position.set(x, groundHeight(x, z), z);
  g.rotation.y = ((i * 71) % 40) / 40 - 0.5;
  return g;
}

function buildCastle(c: Castle): { group: THREE.Group; flag: THREE.Mesh } {
  const g = new THREE.Group();
  const stone = hsl(c.hue, 45, 86);
  const roofColor = hsl(c.hue, 70, 55);
  const keep = box(11, 14, 11, stone);
  keep.position.y = 7;
  const keepTop = new THREE.Mesh(new THREE.ConeGeometry(8.4, 8, 4), new THREE.MeshLambertMaterial({ color: roofColor }));
  keepTop.position.y = 18;
  keepTop.rotation.y = Math.PI / 4;
  keepTop.castShadow = true;
  g.add(keep, keepTop);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 12, 12), new THREE.MeshLambertMaterial({ color: stone }));
    tw.position.set(sx * 8.5, 6, sz * 8.5);
    tw.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5, 12), new THREE.MeshLambertMaterial({ color: roofColor }));
    cap.position.set(sx * 8.5, 14.5, sz * 8.5);
    cap.castShadow = true;
    g.add(tw, cap);
  }
  for (const [px, pz, w, d] of [[0, 8.5, 12, 1.6], [0, -8.5, 12, 1.6], [8.5, 0, 1.6, 12], [-8.5, 0, 1.6, 12]] as const) {
    const wall = box(w, 5, d, stone);
    wall.position.set(px, 2.5, pz);
    g.add(wall);
  }
  const gate = box(3.4, 4.4, 0.4, 0x4a2f22);
  gate.position.set(0, 2.2, 9.4);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 16, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0x4a2f22 }));
  arch.rotation.x = Math.PI / 2;
  arch.rotation.z = Math.PI / 2;
  arch.position.set(0, 4.4, 9.4);
  g.add(gate, arch);
  // Battlements on the walls and the keep, and lit windows.
  const merlon = new THREE.BoxGeometry(1, 1, 1);
  const stoneMat = new THREE.MeshLambertMaterial({ color: stone });
  for (let i = -5; i <= 5; i += 2) {
    for (const [px, pz] of [[i, 8.5], [i, -8.5], [8.5, i], [-8.5, i]] as const) {
      const m = new THREE.Mesh(merlon, stoneMat);
      m.position.set(px, 5.5, pz);
      m.castShadow = true;
      g.add(m);
    }
  }
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
  for (const [wx, wy, wz] of [[-2.6, 9, 5.55], [2.6, 9, 5.55], [0, 11.6, 5.55], [-2.6, 5, 5.55], [2.6, 5, 5.55]] as const) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.2), glow);
    w.position.set(wx, wy, wz);
    g.add(w);
  }
  const pole = box(0.2, 5, 0.2, 0x555555);
  pole.position.y = 24;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshLambertMaterial({ color: roofColor, side: THREE.DoubleSide }));
  flag.position.set(1.7, 25.6, 0);
  g.add(pole, flag);
  g.position.set(c.x, terrainHeight(c.x, c.z), c.z);
  return { group: g, flag };
}

function buildBridge(b: (typeof BRIDGES)[number]): THREE.Group {
  const g = new THREE.Group();
  const deck = box(b.halfLen * 2, 0.35, b.halfWid * 2, 0xb98a55);
  deck.position.set(b.x, BRIDGE_DECK_Y - 0.18, b.z);
  g.add(deck);
  for (const sz of [-1, 1]) {
    const rail = box(b.halfLen * 2, 0.15, 0.2, 0x8a5a33);
    rail.position.set(b.x, BRIDGE_DECK_Y + 0.9, b.z + sz * (b.halfWid - 0.1));
    g.add(rail);
    for (let i = -3; i <= 3; i += 1) {
      const post = box(0.25, 1, 0.25, 0x8a5a33);
      post.position.set(b.x + (i * b.halfLen) / 3.2, BRIDGE_DECK_Y + 0.45, b.z + sz * (b.halfWid - 0.1));
      g.add(post);
    }
  }
  return g;
}

/** Seconds standing still before it greets the viewer, how long it waves, and when it sits down. */
const GREET_AFTER = 1.6;
const GREET_FOR = 2.4;
const SIT_AFTER = 7;

/** A third-person overworld: walk, jump, look around, cross streams and visit castles. */
export function World3DView({ visited, onEnter, names, paused = false, member, onMemberChange }: Props) {
  const nameOf = (c: { id: string; name: string }) => names?.[c.id] ?? c.name;
  const mount = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const arrowRef = useRef<HTMLDivElement>(null);
  const goalRef = useRef<HTMLSpanElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const stick = useRef({ x: 0, y: 0 });
  const jumpQueued = useRef(false);
  const enterRef = useRef<() => void>(() => {});
  const visitedRef = useRef(visited);
  const namesRef = useRef(names);
  const pausedRef = useRef(paused);
  const memberRef = useRef<MemberId>(member ?? "may");
  const [pickerOpen, setPickerOpen] = useState(false);
  const showPicker = member === null || pickerOpen;
  const [near, setNear] = useState<Castle | null>(null);
  const [stickPos, setStickPos] = useState<{ x: number; y: number } | null>(null);
  const [hudNote, setHudNote] = useState("");
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    visitedRef.current = visited;
    namesRef.current = names;
    pausedRef.current = paused || member === null || pickerOpen;
    if (member) memberRef.current = member;
  });
  useEffect(() => {
    if (!paused) mount.current?.focus({ preventScroll: true });
  }, [paused]);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      // No WebGL (old device, blocked GPU): the castles stay reachable from a plain list.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNoGl(true);
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.insertBefore(renderer.domElement, host.firstChild);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block";

    const scene = new THREE.Scene();
    const sky = new THREE.Color(0xbfe6ff);
    scene.background = sky;
    scene.fog = new THREE.Fog(0xcfeeff, 70, 230);
    const camera = new THREE.PerspectiveCamera(58, 1, 0.5, 400);

    scene.add(new THREE.HemisphereLight(0xdff3ff, 0x8fc77a, 1.15));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    const sc = sun.shadow.camera;
    sc.left = -42;
    sc.right = 42;
    sc.top = 42;
    sc.bottom = -42;
    sc.far = 160;
    scene.add(sun, sun.target);

    scene.add(buildTerrain());
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF * 2 + 40, WORLD_HALF * 2 + 40),
      new THREE.MeshPhongMaterial({ color: 0x4ab6ee, transparent: true, opacity: 0.72, shininess: 90, specular: 0xffffff }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER_LEVEL;
    scene.add(water);
    scene.add(buildTrees());
    HOUSES.forEach((h, i) => scene.add(buildHouse(h.x, h.z, i)));
    BRIDGES.forEach((b) => scene.add(buildBridge(b)));
    const flags: THREE.Mesh[] = [];
    CASTLES.forEach((c) => {
      const { group, flag } = buildCastle(c);
      flags.push(flag);
      scene.add(group);
    });

    // A few clouds drifting overhead.
    const clouds = new THREE.Group();
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
    for (let i = 0; i < 14; i += 1) {
      const cl = new THREE.Group();
      for (let j = 0; j < 4; j += 1) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(4 + (j % 2) * 2, 10, 8), cm);
        s.position.set(j * 5 - 7, (j % 2) * 1.2, (j % 3) * 2);
        s.scale.y = 0.55;
        cl.add(s);
      }
      cl.position.set(((i * 97) % 260) - 130, 45 + (i % 4) * 6, ((i * 53) % 260) - 130);
      clouds.add(cl);
    }
    scene.add(clouds);

    // Sky dome: deep blue overhead fading to a warm haze, with a sun.
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { top: { value: new THREE.Color(0x4aa3f0) }, mid: { value: new THREE.Color(0xa9dcff) }, low: { value: new THREE.Color(0xfff0d8) } },
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader:
        "varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low; void main(){ float h = normalize(vP).y; vec3 c = mix(low, mid, smoothstep(-0.05, 0.25, h)); c = mix(c, top, smoothstep(0.25, 0.85, h)); gl_FragColor = vec4(c, 1.0); }",
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(360, 24, 16), skyMat);
    scene.add(skyDome);
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false }));
    scene.add(sunDisc);
    scene.fog = new THREE.Fog(0xe4f2ff, 80, 250);

    // Grass tufts, flowers and rocks scattered over dry land.
    {
      let seed = 7;
      const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      const tuftGeo = new THREE.ConeGeometry(0.09, 0.42, 4);
      tuftGeo.translate(0, 0.21, 0);
      const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshLambertMaterial({ color: 0x4faa4f }), 9000);
      const flowerGeo = new THREE.SphereGeometry(0.17, 6, 5);
      const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), 1800);
      const m = new THREE.Matrix4();
      const col = new THREE.Color();
      const palette = [0xffffff, 0xffb3cf, 0xffe27a, 0xc9a7ff, 0xff8f8f];
      let nt = 0;
      let nf = 0;
      for (let i = 0; i < 30000 && (nt < 9000 || nf < 1800); i += 1) {
        const x = (rnd() * 2 - 1) * (WORLD_HALF - 6);
        const z = (rnd() * 2 - 1) * (WORLD_HALF - 6);
        const h = terrainHeight(x, z);
        if (h < WATER_LEVEL + 0.5 || h > 7 || pathDistance(x, z) < 2.6 || onBridge(x, z)) continue;
        if (nt < 9000 && rnd() < 0.8) {
          const sc = 0.7 + rnd() * 0.9;
          m.compose(new THREE.Vector3(x, h, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6, 0)), new THREE.Vector3(sc, sc * (0.8 + rnd() * 0.8), sc));
          tufts.setMatrixAt(nt, m);
          tufts.setColorAt(nt, col.setHSL(0.26 + rnd() * 0.06, 0.55, 0.32 + rnd() * 0.14));
          nt += 1;
        } else if (nf < 1800 && rnd() < 0.6) {
          m.makeTranslation(x, h + 0.35, z);
          flowers.setMatrixAt(nf, m);
          flowers.setColorAt(nf, col.set(palette[nf % palette.length]));
          nf += 1;
        }
      }
      tufts.count = nt;
      flowers.count = nf;
      scene.add(tufts, flowers);
      // Rocks come from the same data the collision uses: low ones can be hopped onto.
      const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xa4a49c, flatShading: true }), ROCKS.length);
      ROCKS.forEach((k, i) => {
        const sy = k.h * 0.75;
        m.compose(new THREE.Vector3(k.x, k.baseY + k.h - sy, k.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * 1.7, 0)), new THREE.Vector3(k.r * 1.05, sy, k.r * 1.05));
        rockMesh.setMatrixAt(i, m);
        rockMesh.setColorAt(i, col.setHSL(0.1, 0.05, 0.5 + ((i * 13) % 10) / 60));
      });
      rockMesh.castShadow = true;
      rockMesh.receiveShadow = true;
      scene.add(rockMesh);
    }

    // Beacons: a golden light pillar over every castle you have not visited, visible from far away.
    const beacons: THREE.Mesh[] = CASTLES.map((c) => {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 3.4, 90, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.22, depthWrite: false, fog: false, side: THREE.DoubleSide }),
      );
      b.position.set(c.x, terrainHeight(c.x, c.z) + 45, c.z);
      scene.add(b);
      return b;
    });

    // Petals drifting around the sheep.
    const PETALS = 260;
    const petalPos = new Float32Array(PETALS * 3);
    for (let i = 0; i < PETALS; i += 1) petalPos.set([(Math.random() - 0.5) * 50, Math.random() * 14, (Math.random() - 0.5) * 50], i * 3);
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPos, 3));
    const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({ color: 0xffc2da, size: 0.16, transparent: true, opacity: 0.9 }));
    petals.frustumCulled = false;
    scene.add(petals);

    // Gate markers: a soft ring on the ground where you can enter.
    const rings: THREE.Mesh[] = CASTLES.map((c) => {
      const g = gateOf(c);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 3, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(g.x, groundHeight(g.x, g.z) + 0.06, g.z);
      scene.add(ring);
      return ring;
    });

    // Guides wait at each gate: library woni, market liv, garden may, observatory minami, palace zena.
    const GUIDE_FILE: Record<string, string> = { library: "woni", market: "liv", garden: "may", observatory: "minami", palace: "zena" };
    // The portraits have a flat backdrop, so each one is cropped into a round badge.
    const roundTex = (() => {
      const c = document.createElement("canvas");
      c.width = 32;
      c.height = 32;
      const x = c.getContext("2d");
      if (x) {
        const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 32, 32);
      }
      return new THREE.CanvasTexture(c);
    })();
    const guideSprites: THREE.Sprite[] = CASTLES.map((c) => {
      const g = gateOf(c);
      const canvas = document.createElement("canvas");
      canvas.width = 192;
      canvas.height = 192;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const img = new Image();
      img.onload = () => {
        const x = canvas.getContext("2d");
        if (!x) return;
        x.clearRect(0, 0, 192, 192);
        x.save();
        x.beginPath();
        x.arc(96, 96, 88, 0, Math.PI * 2);
        x.clip();
        x.fillStyle = "#fff4dc";
        x.fillRect(0, 0, 192, 192);
        const w = 192;
        const h = (img.height / img.width) * w;
        x.drawImage(img, 0, 4, w, h);
        x.restore();
        x.lineWidth = 8;
        x.strokeStyle = "#e0b04a";
        x.beginPath();
        x.arc(96, 96, 88, 0, Math.PI * 2);
        x.stroke();
        tex.needsUpdate = true;
      };
      img.src = `/game/guides/${GUIDE_FILE[c.id]}.webp`;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      sp.scale.set(3.2, 3.2, 1);
      sp.center.set(0.5, 0);
      sp.position.set(g.x + 4.4, groundHeight(g.x + 4.4, g.z + 1) + 1.4, g.z + 1);
      scene.add(sp);
      return sp;
    });

    // Dust puffs when walking, jumping and landing.
    const DUST = 40;
    const dustPos = new Float32Array(DUST * 3).fill(-999);
    const dustLife = new Float32Array(DUST);
    const dustVel = new Float32Array(DUST * 3);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf5ead2, size: 0.9, map: roundTex, alphaTest: 0.05, transparent: true, opacity: 0.8, depthWrite: false }));
    dust.frustumCulled = false;
    scene.add(dust);
    let dustNext = 0;
    const puff = (x: number, y: number, z: number, n: number) => {
      for (let i = 0; i < n; i += 1) {
        const k = dustNext++ % DUST;
        dustPos.set([x + (Math.random() - 0.5) * 0.6, y + 0.15, z + (Math.random() - 0.5) * 0.6], k * 3);
        dustVel.set([(Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 1.6], k * 3);
        dustLife[k] = 0.55;
      }
    };

    // Minimap: land and water sampled once, castles and the sheep drawn on top.
    const MM = 112;
    const mmBg = document.createElement("canvas");
    mmBg.width = MM;
    mmBg.height = MM;
    {
      const bctx = mmBg.getContext("2d");
      if (bctx) {
        for (let py = 0; py < MM; py += 1) {
          for (let px = 0; px < MM; px += 1) {
            const wx = (px / MM - 0.5) * (WORLD_HALF * 2);
            const wz = (py / MM - 0.5) * (WORLD_HALF * 2);
            const h = groundHeight(wx, wz);
            bctx.fillStyle = h < WATER_LEVEL ? "#5ab8ee" : pathDistance(wx, wz) < 2.4 ? "#ead9b3" : h > 7 ? "#a9b5a0" : "#8fd183";
            bctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }
    const mmCanvas = miniRef.current;
    const mmCtx = mmCanvas?.getContext("2d") ?? null;
    let mmClock = 0;

    const sheep = buildMember(memberRef.current);
    scene.add(sheep.group);

    let walker = initWalker();
    walker.yaw = Math.PI;
    sheep.group.rotation.y = Math.PI;
    // Face the nearest castle at the start.
    let yaw = 0;
    let pitch = 0.32;
    let dist = 11;
    const keys = new Set<string>();
    let dragId: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let nearId: string | null = null;

    const resize = () => {
      const r = host.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(1, r.height);
      camera.fov = camera.aspect < 0.8 ? 70 : 58;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const el = renderer.domElement;
    const down = (e: PointerEvent) => {
      host.focus({ preventScroll: true });
      dragId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      yaw -= (e.clientX - lastX) * 0.006;
      pitch = Math.min(1.45, Math.max(-0.9, pitch + (e.clientY - lastY) * 0.005));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (dragId === e.pointerId) dragId = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      dist = Math.min(22, Math.max(5, dist + e.deltaY * 0.01));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "e" || k === "enter") {
        e.preventDefault();
        enterRef.current();
        return;
      }
      if (k === "c") {
        e.preventDefault();
        sitHeld = !sitHeld;
        idleFor = sitHeld ? SIT_AFTER : 0;
        return;
      }
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    host.addEventListener("keydown", onKeyDown);
    host.addEventListener("keyup", onKeyUp);
    host.addEventListener("blur", () => keys.clear());
    host.focus({ preventScroll: true });

    enterRef.current = () => {
      const c = castleAtGate(walker);
      if (c) onEnter(c.id);
    };

    const proj = new THREE.Vector3();
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let splashUntil = 0;
    let stepClock = 0;
    let wasGrounded = true;
    // Seconds without any input: it turns to the viewer and waves, then sits down. C sits or stands at once.
    let idleFor = 0;
    let sitHeld = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (pausedRef.current) return;
      t += dt;

      // Camera-relative input.
      let up = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      let right = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      up += -stick.current.y;
      right += stick.current.x;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      const jump = jumpQueued.current || keys.has(" ");
      jumpQueued.current = false;
      const mx = fx * up + rx * right;
      const mz = fz * up + rz * right;
      const moveAmount = Math.min(1, Math.hypot(mx, mz));
      walker = stepWalker(walker, { mx, mz, jump }, dt);
      if (walker.splashed) {
        splashUntil = t + 2.2;
        setHudNote("앗, 물에 빠졌어요! 다리를 건너거나 점프로 건너 보세요");
      } else if (splashUntil && t > splashUntil) {
        splashUntil = 0;
        setHudNote("");
      }

      // The figure follows the chosen member, turns to face where it walks and keeps its shadow on the floor.
      sheep.setMember(memberRef.current);
      // Any input, jump or fall puts it back on its feet; standing still it greets the viewer and later sits.
      const busy = walker.moving || !walker.grounded || jump || keys.size > 0;
      if (busy) {
        idleFor = 0;
        sitHeld = false;
      } else idleFor += dt;
      const sit = sitHeld || idleFor >= SIT_AFTER;
      const greet = idleFor >= GREET_AFTER && idleFor < GREET_AFTER + GREET_FOR;
      sheep.animate(dt, {
        speed: walker.moving && walker.grounded ? moveAmount : 0,
        air: !walker.grounded,
        accessory: walker.grounded ? "none" : "umbrella",
        vy: walker.vy,
        sit,
        greet,
      });
      if (right > 0.2) sheep.setFlip(1);
      else if (right < -0.2) sheep.setFlip(-1);
      sheep.setDrop(Math.max(0, walker.y - standingHeight(walker.x, walker.z, walker.y)));
      sheep.group.position.set(walker.x, walker.y, walker.z);
      // Walking, it faces where it goes. Standing around, it turns to look at the viewer (the camera yaw is the direction to it).
      const wantYaw = walker.moving ? walker.yaw : idleFor >= GREET_AFTER ? yaw : null;
      if (wantYaw !== null) {
        let dy = wantYaw - sheep.group.rotation.y;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        sheep.group.rotation.y += dy * Math.min(1, dt * (walker.moving ? 10 : 4));
      }
      const swing = walker.moving && walker.grounded ? Math.sin(t * 14) * 0.7 : walker.grounded ? 0 : 0.5;
      sheep.legs.forEach((l, i) => (l.rotation.x = i % 3 === 0 ? swing : -swing));
      const stretch = walker.grounded ? 1 : 1.12;
      sheep.body.scale.set(2 - stretch, stretch, 2 - stretch);
      sheep.body.position.y = walker.moving && walker.grounded ? Math.abs(Math.sin(t * 14)) * 0.1 : 0;

      // Camera orbit around the sheep, kept above the ground.
      const tx = walker.x;
      const ty = walker.y + 1.8;
      const tz = walker.z;
      const cx = tx + Math.sin(yaw) * Math.cos(pitch) * dist;
      const cz = tz + Math.cos(yaw) * Math.cos(pitch) * dist;
      // Above the horizon the camera stays over the ground; tipped below it, it may go under and look up at the figure and the sky.
      const floorOffset = pitch >= 0 ? 1.2 : 1.2 + pitch * 14;
      const cy = Math.max(ty + Math.sin(pitch) * dist, groundHeight(cx, cz) + floorOffset);
      camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 12));
      camera.lookAt(tx, ty, tz);
      sun.position.set(tx + 40, ty + 60, tz + 25);
      sun.target.position.set(tx, ty, tz);

      skyDome.position.copy(camera.position);
      sunDisc.position.set(camera.position.x + 200, camera.position.y + 170, camera.position.z - 230);
      beacons.forEach((b, i) => {
        b.visible = !visitedRef.current.has(CASTLES[i].id);
        (b.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(t * 2 + i) * 0.05;
      });
      const pp = petalGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PETALS; i += 1) {
        let px = pp.getX(i) + Math.sin(t * 0.7 + i) * dt * 1.2 + dt * 0.8;
        let py = pp.getY(i) - dt * (0.8 + (i % 5) * 0.12);
        let pz = pp.getZ(i) + Math.cos(t * 0.6 + i) * dt * 1.0;
        const ox = px - walker.x;
        const oz = pz - walker.z;
        if (ox > 25) px -= 50;
        if (ox < -25) px += 50;
        if (oz > 25) pz -= 50;
        if (oz < -25) pz += 50;
        if (py < walker.y - 1) py = walker.y + 12;
        pp.setXYZ(i, px, py, pz);
      }
      pp.needsUpdate = true;

      water.position.y = WATER_LEVEL + Math.sin(t * 1.6) * 0.04;
      clouds.children.forEach((c, i) => {
        c.position.x += dt * (1.2 + (i % 3) * 0.4);
        if (c.position.x > 150) c.position.x = -150;
      });
      flags.forEach((f, i) => {
        f.rotation.y = Math.sin(t * 3 + i) * 0.35;
      });
      rings.forEach((r, i) => {
        const done = visitedRef.current.has(CASTLES[i].id);
        (r.material as THREE.MeshBasicMaterial).color.set(done ? 0x7be08a : 0xffe27a);
        const s = 1 + Math.sin(t * 3 + i) * 0.08;
        r.scale.set(s, s, s);
      });

      // Castle labels, compass and gate prompt.
      CASTLES.forEach((c) => {
        const node = labelRefs.current[c.id];
        if (!node) return;
        proj.set(c.x, terrainHeight(c.x, c.z) + 30, c.z).project(camera);
        const d = Math.hypot(walker.x - c.x, walker.z - c.z);
        const r = host.getBoundingClientRect();
        const visible = proj.z < 1 && Math.abs(proj.x) < 1.1 && d > 14;
        node.style.opacity = visible ? "1" : "0";
        node.style.transform = `translate(${((proj.x + 1) / 2) * r.width}px, ${((1 - proj.y) / 2) * r.height}px) translate(-50%, -100%)`;
        const dn = node.querySelector("[data-d]");
        if (dn) dn.textContent = `${Math.round(d)}m`;
      });
      const order = castlesByDistance(walker.x, walker.z, visitedRef.current);
      const goal = order[0];
      if (goal && arrowRef.current && goalRef.current) {
        const dx = goal.castle.x - walker.x;
        const dz = goal.castle.z - walker.z;
        const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
        arrowRef.current.style.transform = `rotate(${ang}rad)`;
        goalRef.current.textContent = `${namesRef.current?.[goal.castle.id] ?? goal.castle.name} ${Math.round(goal.dist)}m`;
      } else if (goalRef.current) {
        goalRef.current.textContent = "모든 성을 다녀왔어요!";
      }
      const gateCastle = castleAtGate(walker);
      const gid = gateCastle?.id ?? null;
      if (gid !== nearId) {
        nearId = gid;
        setNear(gateCastle);
      }

      // Dust, guides, minimap.
      if (walker.grounded && walker.moving) {
        stepClock += dt;
        if (stepClock > 0.14) {
          stepClock = 0;
          puff(walker.x, walker.y, walker.z, 1);
        }
      }
      if (!wasGrounded && walker.grounded) puff(walker.x, walker.y, walker.z, 8);
      if (wasGrounded && !walker.grounded) puff(walker.x, walker.y, walker.z, 5);
      wasGrounded = walker.grounded;
      for (let i = 0; i < DUST; i += 1) {
        if (dustLife[i] > 0) {
          dustLife[i] -= dt;
          dustPos[i * 3] += dustVel[i * 3] * dt;
          dustPos[i * 3 + 1] += dustVel[i * 3 + 1] * dt;
          dustPos[i * 3 + 2] += dustVel[i * 3 + 2] * dt;
          if (dustLife[i] <= 0) dustPos[i * 3 + 1] = -999;
        }
      }
      dustGeo.attributes.position.needsUpdate = true;
      guideSprites.forEach((sp, i) => {
        sp.position.y = groundHeight(sp.position.x, sp.position.z) + 1.4 + Math.abs(Math.sin(t * 2 + i)) * 0.25;
      });
      mmClock += dt;
      if (mmCtx && mmClock > 0.1) {
        mmClock = 0;
        mmCtx.clearRect(0, 0, MM, MM);
        mmCtx.drawImage(mmBg, 0, 0);
        const toMm = (v: number) => (v / (WORLD_HALF * 2) + 0.5) * MM;
        CASTLES.forEach((c) => {
          mmCtx.fillStyle = visitedRef.current.has(c.id) ? "#2fa84f" : "#f2b84b";
          mmCtx.strokeStyle = "#fff";
          mmCtx.lineWidth = 1.5;
          mmCtx.beginPath();
          mmCtx.arc(toMm(c.x), toMm(c.z), 4, 0, Math.PI * 2);
          mmCtx.fill();
          mmCtx.stroke();
        });
        mmCtx.save();
        mmCtx.translate(toMm(walker.x), toMm(walker.z));
        mmCtx.rotate(-sheep.group.rotation.y + Math.PI);
        mmCtx.fillStyle = "#c8003a";
        mmCtx.strokeStyle = "#fff";
        mmCtx.beginPath();
        mmCtx.moveTo(0, -6);
        mmCtx.lineTo(4.5, 5);
        mmCtx.lineTo(-4.5, 5);
        mmCtx.closePath();
        mmCtx.fill();
        mmCtx.stroke();
        mmCtx.restore();
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      sheep.dispose();
      ro.disconnect();
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      host.removeEventListener("keydown", onKeyDown);
      host.removeEventListener("keyup", onKeyUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          const mat = m.material as THREE.Material | THREE.Material[];
          (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
        }
      });
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
    // The scene is built once; props flow through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stickMove(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (box.left + box.width / 2)) / (box.width / 2);
    const dy = (e.clientY - (box.top + box.height / 2)) / (box.height / 2);
    const len = Math.hypot(dx, dy);
    const k = len > 1 ? 1 / len : 1;
    stick.current = { x: dx * k, y: dy * k };
    setStickPos({ x: dx * k, y: dy * k });
  }

  return (
    <div
      ref={mount}
      tabIndex={0}
      role="application"
      aria-label="성들이 있는 들판. WASD나 방향키로 걷고, Space로 점프하고, 마우스를 끌어 둘러봐요. 성 앞에서 E나 Enter로 들어가요"
      className="relative size-full overflow-hidden rounded-2xl bg-sky-200 outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      {noGl && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-y-auto bg-linear-to-b from-sky-200 to-emerald-200 p-4">
          <p className="text-center text-sm font-semibold text-village-plum">이 기기에서는 3D 들판을 열 수 없어서 성 목록으로 보여 드려요.</p>
          {CASTLES.map((c) => (
            <button key={c.id} type="button" onClick={() => onEnter(c.id)} className="h-11 w-full max-w-xs rounded-full bg-white/90 text-sm font-bold text-village-plum shadow">
              {visited.has(c.id) ? "✅ " : "🏰 "}
              {nameOf(c)}
            </button>
          ))}
        </div>
      )}
      {CASTLES.map((c) => (
        <div
          key={c.id}
          ref={(n) => {
            labelRefs.current[c.id] = n;
          }}
          className="pointer-events-none absolute top-0 left-0 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-village-plum shadow transition-opacity"
          style={{ opacity: 0 }}
        >
          {visited.has(c.id) ? "✅ " : "🏰 "}
          {nameOf(c)} <span data-d className="font-medium text-neutral-500" />
        </div>
      ))}

      {showPicker && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/55 p-4 backdrop-blur-sm">
          <p className="text-center text-base font-bold text-white">함께 걸을 멤버를 골라요</p>
          <ul className="grid w-full max-w-md grid-cols-3 gap-2 sm:grid-cols-5">
            {MEMBER_IDS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    onMemberChange(id);
                    setPickerOpen(false);
                  }}
                  aria-label={`${MEMBER_NAMES[id]} 고르기`}
                  className={`flex w-full flex-col items-center gap-1 rounded-2xl bg-white/90 p-1.5 shadow ring-2 transition active:scale-95 ${member === id ? "ring-village-gold" : "ring-transparent"}`}
                >
                  <PuppetView member={id} walking className="h-40 w-auto" />
                  <span className="text-xs font-bold text-village-plum">{MEMBER_NAMES[id]}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {member !== null && !showPicker && (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="absolute top-2 left-2 z-10 h-9 rounded-full bg-white/90 px-3 text-xs font-bold text-village-plum shadow"
        >
          👤 {MEMBER_NAMES[member]}
        </button>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-2 flex flex-col items-center gap-1">
        <div className="flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-village-plum shadow">
          <div ref={arrowRef} aria-hidden className="text-base leading-none">⬆️</div>
          <span ref={goalRef} />
        </div>
        {hudNote && <div className="rounded-full bg-sky-600/90 px-3 py-1 text-xs font-semibold text-white shadow">{hudNote}</div>}
      </div>

      <canvas ref={miniRef} width={112} height={112} aria-hidden className="pointer-events-none absolute top-14 right-3 size-24 rounded-xl ring-2 ring-white/80 md:size-28" />

      <div className="pointer-events-none absolute bottom-2 left-3 hidden rounded-full bg-black/35 px-3 py-1 text-[11px] text-white md:block">
        WASD·방향키 걷기 · Space 점프 · 마우스 끌기 둘러보기
      </div>

      {near && (
        <button
          type="button"
          onClick={() => enterRef.current()}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-village-gold px-5 py-2.5 text-sm font-bold text-neutral-900 shadow-lg md:bottom-14"
        >
          {nameOf(near)} 들어가기 (E)
        </button>
      )}

      <div
        className="absolute bottom-4 left-4 size-28 touch-none rounded-full bg-white/35 ring-2 ring-white/60 md:hidden"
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
        className="absolute right-4 bottom-4 size-16 touch-none rounded-full bg-white/90 text-sm font-bold text-village-plum shadow-lg active:scale-95 md:hidden"
      >
        점프
      </button>
    </div>
  );
}
