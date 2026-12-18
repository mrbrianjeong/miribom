// Builds the six castle rooms out of basic three.js shapes (no external assets).
// Every floor has its own silhouette, palette, floor pattern, light and moving things.

import * as THREE from "three";

import { CASTLE_FLOORS } from "@/lib/game/castle-floors";
import { TILE, isWall, type Hotspot, type WalkMap } from "@/lib/game/walk";
import type { FloorId } from "@/lib/quest/types";

export type RoomHandle = {
  group: THREE.Group;
  background: THREE.Color;
  fog: THREE.Fog;
  /** Per-frame animation (sheep, scrolls, chandelier, stars). `t` is seconds. */
  update: (t: number) => void;
  /** Mark hotspots: locked ones turn grey, finished ones green. */
  setStates: (locked: ReadonlySet<string>, done: ReadonlySet<string>) => void;
  dispose: () => void;
};

type Theme = { wall: number; wallH: number; sky: number; fogNear: number; fogFar: number; ceiling: number | null; ambient: number; ground: number };

const THEMES: Record<FloorId, Theme> = {
  1: { wall: 0x5f9f58, wallH: 1.5, sky: 0x9fd8f0, fogNear: 14, fogFar: 40, ceiling: null, ambient: 1.05, ground: 0x7cc06b },
  2: { wall: 0x7a4c2c, wallH: 3.6, sky: 0x1b120b, fogNear: 10, fogFar: 30, ceiling: 0x4a2f1a, ambient: 1.5, ground: 0x6b4527 },
  3: { wall: 0x1c2a52, wallH: 3.6, sky: 0x0e1530, fogNear: 10, fogFar: 30, ceiling: 0x141d3c, ambient: 1.0, ground: 0xe9e4d6 },
  4: { wall: 0x7a1f3d, wallH: 4.4, sky: 0x2a0a18, fogNear: 12, fogFar: 36, ceiling: 0x3b1022, ambient: 0.85, ground: 0xf0c4d4 },
  5: { wall: 0xe9dcc2, wallH: 4.2, sky: 0xcfe6f5, fogNear: 14, fogFar: 40, ceiling: 0xd7c8a8, ambient: 1.1, ground: 0xc9a06a },
  6: { wall: 0x4a47a0, wallH: 3.2, sky: 0x07061c, fogNear: 10, fogFar: 32, ceiling: null, ambient: 0.65, ground: 0x2a2760 },
};

/** Sets position and rotation (three.js makes those properties read-only, so Object.assign can't). */
function put<T extends THREE.Object3D>(o: T, p: { position?: THREE.Vector3; rotation?: THREE.Euler }): T {
  if (p.position) o.position.copy(p.position);
  if (p.rotation) o.rotation.copy(p.rotation);
  return o;
}

const LOW_H = 0.9;
const mat = (color: number, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const glow = (color: number) => new THREE.MeshBasicMaterial({ color });

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** A floor pattern that differs per floor, not just in color. */
function floorTexture(floor: FloorId, w: number, d: number): THREE.CanvasTexture {
  const reps: [number, number] = [w / 4, d / 4];
  switch (floor) {
    case 1:
      return canvasTex(256, (g, s) => {
        g.fillStyle = "#7cc06b";
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 260; i += 1) {
          g.fillStyle = i % 2 ? "#6fb25f" : "#8dd07b";
          g.fillRect(((i * 53) % s), ((i * 97) % s), 2, 7);
        }
        g.fillStyle = "#cfc6b4";
        g.fillRect(s / 2 - 22, 0, 44, s);
        g.fillStyle = "#b9af9a";
        for (let y = 0; y < s; y += 32) g.fillRect(s / 2 - 22, y, 44, 2);
      }, [w / 20, d / 20]);
    case 2:
      return canvasTex(256, (g, s) => {
        for (let i = 0; i < 8; i += 1) {
          g.fillStyle = i % 2 ? "#8a5a33" : "#7a4b28";
          g.fillRect(0, (i * s) / 8, s, s / 8 - 2);
        }
      }, reps);
    case 3:
      return canvasTex(128, (g, s) => {
        for (let i = 0; i < 2; i += 1) for (let j = 0; j < 2; j += 1) {
          g.fillStyle = (i + j) % 2 ? "#f1ecdd" : "#1d2b57";
          g.fillRect((i * s) / 2, (j * s) / 2, s / 2, s / 2);
        }
      }, [w / 2.8, d / 2.8]);
    case 4:
      return canvasTex(128, (g, s) => {
        const gr = g.createLinearGradient(0, 0, s, s);
        gr.addColorStop(0, "#f7d6e2");
        gr.addColorStop(1, "#e9a9c1");
        g.fillStyle = gr;
        g.fillRect(0, 0, s, s);
        g.strokeStyle = "rgba(255,255,255,0.7)";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, s / 2);
        g.lineTo(s / 2, 0);
        g.lineTo(s, s / 2);
        g.lineTo(s / 2, s);
        g.closePath();
        g.stroke();
      }, [w / 5.6, d / 5.6]);
    case 5:
      return canvasTex(256, (g, s) => {
        g.fillStyle = "#c9a06a";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#b98d55";
        for (let i = 0; i < 6; i += 1) g.fillRect((i * s) / 6, 0, 2, s);
        const cols = ["#e53935", "#1e88e5", "#fdd835", "#43a047", "#8e24aa"];
        for (let i = 0; i < 14; i += 1) {
          g.fillStyle = cols[i % 5];
          g.beginPath();
          g.arc((i * 71) % s, (i * 43) % s, 5 + (i % 4) * 3, 0, Math.PI * 2);
          g.fill();
        }
      }, [w / 8, d / 8]);
    default:
      return canvasTex(512, (g, s) => {
        g.fillStyle = "#2a2760";
        g.fillRect(0, 0, s, s);
        g.strokeStyle = "#c9d2ff";
        g.lineWidth = 3;
        for (let r = 60; r < s / 2; r += 60) {
          g.beginPath();
          g.arc(s / 2, s / 2, r, 0, Math.PI * 2);
          g.stroke();
        }
        const pts = [[256, 40], [330, 120], [400, 150], [150, 330], [256, 470], [100, 200], [380, 360]];
        g.fillStyle = "#fff6c0";
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
        for (const [x, y] of pts) {
          g.beginPath();
          g.arc(x, y, 7, 0, Math.PI * 2);
          g.fill();
        }
      });
  }
}

export function buildRoom(floor: FloorId, hotspots: readonly Hotspot[]): RoomHandle {
  const layout = CASTLE_FLOORS[floor];
  const map: WalkMap = layout.map;
  const th = THEMES[floor];
  const group = new THREE.Group();
  const anims: ((t: number) => void)[] = [];
  const disposables: { dispose: () => void }[] = [];
  const own = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const W = Math.max(...map.map((r) => r.length)) * TILE;
  const D = map.length * TILE;
  const at = (col: number, row: number) => new THREE.Vector3((col + 0.5) * TILE, 0, (row + 0.5) * TILE);
  const add = (o: THREE.Object3D, p?: THREE.Vector3) => {
    if (p) o.position.copy(p);
    group.add(o);
    return o;
  };

  // Lights.
  group.add(new THREE.HemisphereLight(0xffffff, th.ground, th.ambient));
  const sun = new THREE.DirectionalLight(0xffffff, floor === 1 ? 1.4 : 0.55);
  sun.position.set(W * 0.3, 12, D * 0.2);
  group.add(sun);
  const warm = new THREE.PointLight(floor === 6 ? 0x9fb0ff : 0xffd9a0, floor === 1 ? 0 : 30, 30, 1.4);
  warm.position.set(W / 2, th.wallH - 0.6, D / 2);
  group.add(warm);

  // Floor and ceiling.
  const floorMat = own(floor === 4 ? new THREE.MeshPhongMaterial({ map: own(floorTexture(floor, W, D)), shininess: 90, specular: 0x888888 }) : new THREE.MeshLambertMaterial({ map: own(floorTexture(floor, W, D)) }));
  const ground = new THREE.Mesh(own(new THREE.PlaneGeometry(W, D)), floorMat);
  ground.rotation.x = -Math.PI / 2;
  add(ground, new THREE.Vector3(W / 2, 0, D / 2));
  if (th.ceiling !== null) {
    const ceil = new THREE.Mesh(own(new THREE.PlaneGeometry(W, D)), own(mat(th.ceiling, { side: THREE.DoubleSide })));
    ceil.rotation.x = Math.PI / 2;
    add(ceil, new THREE.Vector3(W / 2, th.wallH, D / 2));
  }

  // Walls: only wall tiles that touch the walkable room are built.
  const wallTiles: [number, number][] = [];
  for (let r = 0; r < map.length; r += 1) {
    for (let c = 0; c < map[r].length; c += 1) {
      if (!isWall(map, c, r)) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dc, dr]) => !isWall(map, c + dc, r + dr));
      if (near) wallTiles.push([c, r]);
    }
  }
  // Floors 3 and 6 keep their middle block as a low pedestal (scale, telescope) instead of a tall wall.
  const isLow = (c: number, r: number) => (floor === 3 || floor === 6) && c >= 5 && c <= 8 && r >= 5 && r <= 8;
  const tall = wallTiles.filter(([c, r]) => !isLow(c, r));
  const low = wallTiles.filter(([c, r]) => isLow(c, r));
  const walls = new THREE.InstancedMesh(own(new THREE.BoxGeometry(TILE, th.wallH, TILE)), own(mat(th.wall)), tall.length);
  tall.forEach(([c, r], i) => walls.setMatrixAt(i, new THREE.Matrix4().makeTranslation((c + 0.5) * TILE, th.wallH / 2, (r + 0.5) * TILE)));
  group.add(walls);
  if (low.length) {
    const ped = new THREE.InstancedMesh(own(new THREE.BoxGeometry(TILE, LOW_H, TILE)), own(mat(floor === 3 ? 0x2c3c78 : 0x6a66c0)), low.length);
    low.forEach(([c, r], i) => ped.setMatrixAt(i, new THREE.Matrix4().makeTranslation((c + 0.5) * TILE, LOW_H / 2, (r + 0.5) * TILE)));
    group.add(ped);
  }
  // A pale cap trim so wall tops read against the dark ceiling and sky.
  const trim = new THREE.InstancedMesh(own(new THREE.BoxGeometry(TILE * 1.02, 0.12, TILE * 1.02)), own(mat(0xd9c9a3)), tall.length);
  tall.forEach(([c, r], i) => trim.setMatrixAt(i, new THREE.Matrix4().makeTranslation((c + 0.5) * TILE, th.wallH + 0.02, (r + 0.5) * TILE)));
  group.add(trim);

  const sheepList: THREE.Group[] = [];
  const bob: THREE.Object3D[] = [];

  // Floor specific furnishings.
  if (floor === 1) {
    // Fountain in the middle, hedge tufts, a castle gate behind the stairs and wandering sheep.
    const f = new THREE.Group();
    f.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(1.6, 1.8, 0.5, 20)), own(mat(0xcfc6b4))), { position: new THREE.Vector3(0, 0.25, 0) }));
    f.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(1.35, 1.35, 0.52, 20)), own(mat(0x6ec6f0, { emissive: 0x103040 }))), { position: new THREE.Vector3(0, 0.27, 0) }));
    f.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 10)), own(mat(0xcfc6b4))), { position: new THREE.Vector3(0, 0.9, 0) }));
    const drops = Array.from({ length: 6 }, (_, i) => {
      const d = new THREE.Mesh(own(new THREE.SphereGeometry(0.09, 8, 6)), own(glow(0xbfe9ff)));
      f.add(d);
      return { d, i };
    });
    anims.push((t) => drops.forEach(({ d, i }) => d.position.set(Math.cos(i) * 0.7 * ((t * 0.7 + i / 6) % 1), 1.6 - 1.4 * ((t * 0.7 + i / 6) % 1) ** 2, Math.sin(i) * 0.7 * ((t * 0.7 + i / 6) % 1))));
    add(f, at(7, 7));
    const gateP = at(layout.slots.up.col, layout.slots.up.row);
    for (const sx of [-1.6, 1.6]) add(new THREE.Mesh(own(new THREE.BoxGeometry(0.8, 4.2, 0.8)), own(mat(0xc7c1b3))), new THREE.Vector3(gateP.x + sx, 2.1, gateP.z - 0.9));
    add(new THREE.Mesh(own(new THREE.BoxGeometry(4.0, 0.8, 0.9)), own(mat(0xc7c1b3))), new THREE.Vector3(gateP.x, 4.4, gateP.z - 0.9));
    for (let i = 0; i < 4; i += 1) {
      const s = new THREE.Group();
      s.add(put(new THREE.Mesh(own(new THREE.SphereGeometry(0.42, 10, 8)), own(mat(0xfdfcf6))), { position: new THREE.Vector3(0, 0.5, 0) }));
      s.add(put(new THREE.Mesh(own(new THREE.SphereGeometry(0.2, 8, 6)), own(mat(0x3a3330))), { position: new THREE.Vector3(0, 0.62, 0.4) }));
      s.userData = { cx: 7 * TILE + Math.cos(i * 1.7) * 3.2, cz: 7.5 * TILE + Math.sin(i * 1.7) * 3.2, r: 1.1 + i * 0.3, ph: i * 1.3 };
      group.add(s);
      sheepList.push(s);
    }
    anims.push((t) => sheepList.forEach((s) => {
      const u = s.userData as { cx: number; cz: number; r: number; ph: number };
      const a = t * 0.18 + u.ph;
      s.position.set(u.cx + Math.cos(a) * u.r, 0, u.cz + Math.sin(a) * u.r);
      s.rotation.y = -a;
    }));
  }
  if (floor === 2) {
    // Bookcases wrap the inner block: five rows, one per element color.
    const els = [0x4caf50, 0xe53935, 0xd9a321, 0xeeeeee, 0x1e88e5];
    const books = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.16, 0.5, 0.26)), own(mat(0xffffff)), 1500);
    let n = 0;
    const dummy = new THREE.Object3D();
    for (const [c, r] of wallTiles) {
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (isWall(map, c + dc, r + dr) || n > 1490) continue;
        for (let k = 0; k < 8; k += 1) {
          const along = ((k % 4) - 1.5) * 0.32;
          dummy.position.set((c + 0.5) * TILE + dc * (TILE / 2 + 0.12) + (dc === 0 ? along : 0), 0.45 + Math.floor(k / 4) * 1.1, (r + 0.5) * TILE + dr * (TILE / 2 + 0.12) + (dr === 0 ? along : 0));
          dummy.rotation.y = dr === 0 ? Math.PI / 2 : 0;
          dummy.updateMatrix();
          books.setMatrixAt(n, dummy.matrix);
          books.setColorAt(n, new THREE.Color(els[(c + r + k) % 5]));
          n += 1;
        }
      }
    }
    books.count = n;
    group.add(books);
    const scrolls = Array.from({ length: 6 }, (_, i) => {
      const s = new THREE.Mesh(own(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 10)), own(mat(0xf3e2b3, { emissive: 0x3a2a0a })));
      s.rotation.z = Math.PI / 2;
      add(s, at(3 + i * 2, 1 + (i % 3) * 4));
      return s;
    });
    anims.push((t) => scrolls.forEach((s, i) => { s.position.y = 1.9 + Math.sin(t * 1.2 + i) * 0.25; s.rotation.y = t * 0.6 + i; }));
    for (const p of [at(2, 2), at(12, 2), at(2, 10)]) {
      const candle = new THREE.Mesh(own(new THREE.SphereGeometry(0.12, 8, 6)), own(glow(0xffb347)));
      add(candle, p.setY(2.4));
      bob.push(candle);
    }
  }
  if (floor === 3) {
    // Big balance scale on the center block, coin piles, round vault doors on the walls.
    const gold = own(mat(0xf2c14e, { emissive: 0x5a4210 }));
    const beam = new THREE.Group();
    beam.add(new THREE.Mesh(own(new THREE.BoxGeometry(3.6, 0.14, 0.14)), gold));
    for (const sx of [-1.8, 1.8]) beam.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.7, 0.5, 0.12, 16)), gold), { position: new THREE.Vector3(sx, -0.9, 0) }));
    add(new THREE.Mesh(own(new THREE.CylinderGeometry(0.12, 0.2, 2.6, 10)), gold), at(6, 6).setY(LOW_H + 1.3));
    add(beam, at(6, 6).setY(LOW_H + 2.6));
    anims.push((t) => (beam.rotation.z = Math.sin(t * 0.8) * 0.09));
    for (const [c, r] of [[3, 3], [9, 3], [3, 9], [10, 7], [2, 6]]) add(new THREE.Mesh(own(new THREE.ConeGeometry(0.55, 0.7, 12)), gold), at(c, r).setY(0.35));
    for (const [c, r] of [[1, 5], [11, 5]]) {
      const door = new THREE.Mesh(own(new THREE.TorusGeometry(0.9, 0.12, 8, 24)), own(mat(0xb9c2d6)));
      door.rotation.y = c < 6 ? Math.PI / 2 : -Math.PI / 2;
      add(door, at(c, r).setY(1.4).add(new THREE.Vector3(c < 6 ? 0.45 : -0.45, 0, 0)));
    }
  }
  if (floor === 4) {
    // Chandelier ring with a spinning light, a long table, curtains and dancing silhouettes.
    const ring = new THREE.Group();
    ring.add(new THREE.Mesh(own(new THREE.TorusGeometry(1.2, 0.07, 8, 28)), own(mat(0xf2c14e))));
    for (let i = 0; i < 8; i += 1) ring.add(put(new THREE.Mesh(own(new THREE.SphereGeometry(0.11, 8, 6)), own(glow(0xfff0b0))), { position: new THREE.Vector3(Math.cos((i / 8) * 6.283) * 1.2, 0.12, Math.sin((i / 8) * 6.283) * 1.2) }));
    ring.rotation.x = Math.PI / 2;
    const chand = new THREE.Group();
    chand.add(ring);
    add(chand, new THREE.Vector3(W / 2, th.wallH - 0.9, D / 2));
    const spin = new THREE.PointLight(0xff9fc8, 12, 14, 1.5);
    group.add(spin);
    anims.push((t) => { chand.rotation.y = t * 0.5; spin.position.set(W / 2 + Math.cos(t * 0.8) * 4, 3, D / 2 + Math.sin(t * 0.8) * 3); });
    add(new THREE.Mesh(own(new THREE.BoxGeometry(5.4, 0.12, 0.9)), own(mat(0x8d5a3b))), at(9, 7).setY(0.85));
    add(new THREE.Mesh(own(new THREE.BoxGeometry(6, 0.3, 2)), own(mat(0x5d1329))), at(9, 1).setY(0.15));
    const dancers = Array.from({ length: 5 }, (_, i) => {
      const d = new THREE.Mesh(own(new THREE.CapsuleGeometry(0.28, 1.0, 4, 8)), own(mat(0x1a0a12)));
      add(d, at(5 + i * 2, 5 + (i % 2)));
      return d;
    });
    anims.push((t) => dancers.forEach((d, i) => { d.position.y = 0.8 + Math.abs(Math.sin(t * 3 + i)) * 0.2; d.rotation.z = Math.sin(t * 2 + i) * 0.25; }));
  }
  if (floor === 5) {
    // Scaffolds (poles + planks), paint buckets, a half-painted mural and a big bright window.
    for (const cc of [4, 12]) {
      for (const [dc, dr] of [[-0.9, 0.4], [0.9, 0.4], [-0.9, 3.4], [0.9, 3.4]]) {
        add(new THREE.Mesh(own(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6)), own(mat(0x8a6a3c))), new THREE.Vector3(cc * TILE + dc * TILE, 1.7, (dr + 0.4) * TILE));
      }
      add(new THREE.Mesh(own(new THREE.BoxGeometry(TILE * 3.2, 0.1, TILE * 3)), own(mat(0xa77c43))), new THREE.Vector3(cc * TILE + TILE * 0.1, 2.2, 2.2 * TILE));
    }
    const mural = new THREE.Mesh(
      own(new THREE.PlaneGeometry(TILE * 7, 3)),
      own(new THREE.MeshBasicMaterial({ map: own(canvasTex(256, (g, s) => {
        g.fillStyle = "#f7f1e1";
        g.fillRect(0, 0, s, s);
        const cols = ["#e53935", "#fdd835", "#1e88e5", "#43a047"];
        cols.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(40 + i * 55, 120 + (i % 2) * 30, 34, 0, 7); g.fill(); });
      })) })),
    );
    add(mural, new THREE.Vector3(W / 2, 1.9, 2 * TILE - 0.01));
    const cols = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0x8e24aa];
    cols.forEach((c, i) => add(new THREE.Mesh(own(new THREE.CylinderGeometry(0.28, 0.24, 0.5, 12)), own(mat(c))), at(2 + i * 3, 8).setY(0.25)));
    add(new THREE.Mesh(own(new THREE.PlaneGeometry(TILE * 5, 2.2)), own(glow(0xdff1ff))), new THREE.Vector3(W / 2, 2.4, D - 1.5 * TILE + 0.62));
    ((group.children[group.children.length - 1]) as THREE.Mesh).rotation.y = Math.PI;
  }
  if (floor === 6) {
    // Dome with slowly turning stars, a telescope on the middle block and a lit roof door.
    const dome = new THREE.Mesh(own(new THREE.SphereGeometry(Math.max(W, D) * 0.62, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), own(new THREE.MeshBasicMaterial({ color: 0x0a0830, side: THREE.BackSide })));
    add(dome, new THREE.Vector3(W / 2, th.wallH, D / 2));
    const N = 220;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i += 1) {
      const a = (i * 2.399) % 6.283;
      const e = 0.15 + ((i * 0.137) % 1) * 1.3;
      const rr = Math.max(W, D) * 0.6;
      pos.set([Math.cos(a) * Math.cos(e) * rr, Math.sin(e) * rr, Math.sin(a) * Math.cos(e) * rr], i * 3);
    }
    const geo = own(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const starMat = own(new THREE.PointsMaterial({ color: 0xfff6c8, size: 0.3, sizeAttenuation: true }));
    const stars = new THREE.Points(geo, starMat);
    add(stars, new THREE.Vector3(W / 2, th.wallH, D / 2));
    anims.push((t) => { stars.rotation.y = t * 0.02; starMat.size = 0.28 + Math.sin(t * 2) * 0.06; });
    const tel = new THREE.Group();
    tel.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.22, 0.3, 2.4, 12)), own(mat(0xc9ced9))), { rotation: new THREE.Euler(0.9, 0, 0), position: new THREE.Vector3(0, 2.2, 0) }));
    for (let i = 0; i < 3; i += 1) tel.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6)), own(mat(0x6b6f80))), { position: new THREE.Vector3(Math.cos(i * 2.09) * 0.5, 0.95, Math.sin(i * 2.09) * 0.5) }));
    add(tel, at(7, 7).setY(LOW_H));
    const doorP = at(layout.slots.up.col, layout.slots.up.row);
    const arch = new THREE.Mesh(own(new THREE.TorusGeometry(1.1, 0.14, 8, 24, Math.PI)), own(mat(0xf2c14e, { emissive: 0x5a4210 })));
    add(arch, new THREE.Vector3(doorP.x, 1.0, doorP.z - 0.6));
    add(new THREE.Mesh(own(new THREE.CircleGeometry(1.0, 24, 0, Math.PI)), own(glow(0xffe9a8))), new THREE.Vector3(doorP.x, 1.0, doorP.z - 0.62));
  }

  // Hotspot props.
  const rings = new Map<string, THREE.Mesh>();
  const accent: Record<FloorId, number> = { 1: 0xf4f0d0, 2: 0xd9a321, 3: 0xf2c14e, 4: 0xff7aa8, 5: 0x1e88e5, 6: 0x9fb0ff };
  for (const h of hotspots) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(own(new THREE.TorusGeometry(0.75, 0.05, 6, 28)), own(new THREE.MeshBasicMaterial({ color: 0xffd36b })));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);
    rings.set(h.id, ring);
    const body = new THREE.Group();
    if (h.kind === "guide") {
      body.add(put(new THREE.Mesh(own(new THREE.CapsuleGeometry(0.3, 0.7, 4, 10)), own(mat(accent[floor]))), { position: new THREE.Vector3(0, 0.75, 0) }));
      body.add(put(new THREE.Mesh(own(new THREE.SphereGeometry(0.28, 12, 10)), own(mat(0xfff1dc))), { position: new THREE.Vector3(0, 1.55, 0) }));
      for (const sx of [-0.1, 0.1]) body.add(put(new THREE.Mesh(own(new THREE.SphereGeometry(0.04, 6, 6)), own(glow(0x222222))), { position: new THREE.Vector3(sx, 1.6, 0.25) }));
    } else if (h.kind === "mission") {
      const m = own(mat(accent[floor], { emissive: 0x332a10 }));
      if (floor === 1) {
        for (const sx of [-0.25, 0.25]) body.add(put(new THREE.Mesh(own(new THREE.BoxGeometry(0.06, 2.4, 0.06)), m), { position: new THREE.Vector3(sx, 1.2, 0) }));
        for (let i = 0; i < 6; i += 1) body.add(put(new THREE.Mesh(own(new THREE.BoxGeometry(0.5, 0.05, 0.05)), m), { position: new THREE.Vector3(0, 0.3 + i * 0.4, 0) }));
      } else if (floor === 2) body.add(put(new THREE.Mesh(own(new THREE.BoxGeometry(1.2, 1.6, 0.4)), own(mat(0x8d5a3b))), { position: new THREE.Vector3(0, 0.8, 0) }), put(new THREE.Mesh(own(new THREE.BoxGeometry(1.0, 0.2, 0.42)), own(mat(0xe53935))), { position: new THREE.Vector3(0, 1.2, 0.02) }));
      else if (floor === 3) body.add(put(new THREE.Mesh(own(new THREE.BoxGeometry(1.4, 0.12, 0.14)), m), { position: new THREE.Vector3(0, 1.6, 0) }), put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.06, 0.1, 1.6, 8)), m), { position: new THREE.Vector3(0, 0.8, 0) }));
      else if (floor === 4) body.add(put(new THREE.Mesh(own(new THREE.ConeGeometry(0.45, 1.5, 6)), own(mat(0xbfe9ff, { transparent: true, opacity: 0.75 }))), { position: new THREE.Vector3(0, 0.75, 0) }));
      else if (floor === 5) body.add(put(new THREE.Mesh(own(new THREE.BoxGeometry(1.0, 1.2, 0.06)), own(mat(0xf7f1e1))), { position: new THREE.Vector3(0, 1.4, 0), rotation: new THREE.Euler(-0.15, 0, 0) }), put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6)), own(mat(0x8a6a3c))), { position: new THREE.Vector3(0, 0.8, -0.2) }));
      else body.add(put(new THREE.Mesh(own(new THREE.OctahedronGeometry(0.5)), own(glow(0xc9d2ff))), { position: new THREE.Vector3(0, 1.3, 0) }));
      bob.push(body);
    } else if (h.kind === "bonus") {
      body.add(put(new THREE.Mesh(own(new THREE.IcosahedronGeometry(0.28)), own(glow(0xff9de2))), { position: new THREE.Vector3(0, 1.1, 0) }));
      body.add(put(new THREE.Mesh(own(new THREE.CylinderGeometry(0.3, 0.38, 0.6, 8)), own(mat(0x6d5a8a))), { position: new THREE.Vector3(0, 0.3, 0) }));
      bob.push(body);
    } else {
      const up = h.kind !== "stairs-down";
      for (let i = 0; i < 4; i += 1) body.add(put(new THREE.Mesh(own(new THREE.BoxGeometry(1.6, 0.18, 0.5)), own(mat(up ? 0xe9e1cf : 0xb7ae9c))), { position: new THREE.Vector3(0, 0.09 + (up ? i : 3 - i) * 0.18, -0.6 + i * 0.5) }));
      body.add(put(new THREE.Mesh(own(new THREE.ConeGeometry(0.22, 0.45, 4)), own(glow(up ? 0xffd36b : 0x9fd8f0))), { position: new THREE.Vector3(0, 2.0, 0), rotation: new THREE.Euler(up ? 0 : Math.PI, 0, 0) }));
    }
    g.add(body);
    g.position.set(h.x, 0, h.z);
    // Face the room center so guides and objects are seen from the front.
    g.rotation.y = Math.atan2(W / 2 - h.x, D / 2 - h.z);
    group.add(g);
  }
  anims.push((t) => {
    bob.forEach((b, i) => { b.position.y = Math.sin(t * 1.6 + i) * 0.08; b.rotation.y = t * 0.5; });
    rings.forEach((r, id) => { r.scale.setScalar(1 + Math.sin(t * 3 + id.length) * 0.06); });
  });

  return {
    group,
    background: new THREE.Color(th.sky),
    fog: new THREE.Fog(th.sky, th.fogNear, th.fogFar),
    update: (t) => anims.forEach((a) => a(t)),
    setStates: (locked, done) => {
      rings.forEach((ring, id) => {
        (ring.material as THREE.MeshBasicMaterial).color.set(locked.has(id) ? 0x8a8a8a : done.has(id) ? 0x6bd68a : 0xffd36b);
      });
    },
    dispose: () => {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      disposables.forEach((d) => d.dispose());
    },
  };
}
