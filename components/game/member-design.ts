import * as THREE from "three";

import type { MemberId } from "./member";

// 3D 인형의 겉모습을 리센느 멤버 일러스트(public/game/guides)에 맞춘다. 모델은 다섯 명이 같은 뼈대와 부위 이름을 쓰고
// 색만 다르므로, 부위 이름으로 역할(머리카락, 겉옷, 치마 …)을 알아내 일러스트에서 뽑은 색을 입히고,
// 얼굴에는 일러스트에서 오려 낸 얼굴 그림(public/game/models/face-<id>.webp)을 둥글게 덧붙인다.

type Palette = {
  hair: number;
  jacket: number;
  skirt: number;
  shoes: number;
  socks: number;
  /** Beret on woni and zena. */
  hat?: number;
  /** Hair bows (minami, may) or the small ornament on the hat. */
  ornament?: { kind: "bow" | "flower" | "star"; color: number };
};

const PALETTE: Record<MemberId, Palette> = {
  woni: { hair: 0x6a4630, jacket: 0x9ccd6b, skirt: 0xf3e6c8, shoes: 0x6e4a3a, socks: 0xfff3e6, hat: 0x86a244, ornament: { kind: "flower", color: 0xfff1a8 } },
  liv: { hair: 0x2a2530, jacket: 0x35313a, skirt: 0x6a6470, shoes: 0x2e282c, socks: 0x3a3338 },
  minami: { hair: 0x2c2736, jacket: 0xc8d9f7, skirt: 0x3f72e6, shoes: 0x3b4a80, socks: 0xffffff, ornament: { kind: "bow", color: 0x4f7ee8 } },
  may: { hair: 0x8b5a33, jacket: 0xf6c935, skirt: 0xf4e3bb, shoes: 0x6e4a3a, socks: 0xfff3e6, ornament: { kind: "bow", color: 0xf7d046 } },
  zena: { hair: 0x7c5aa8, jacket: 0xb99cf0, skirt: 0xa98be0, shoes: 0x7a5cc4, socks: 0xf6ecff, hat: 0x6c4fb0, ornament: { kind: "star", color: 0xffd84a } },
};

const SKIN = 0xffe0cc;
/** Eyes, cheeks and mouth of the plain model (the drawn face replaces them) and its loose gold bead. */
const HIDDEN = new Set(["part_5", "part_12", "part_6", "part_13", "part_18", "part_21"]);

function roleColor(name: string, p: Palette): number | null {
  if (["part_1", "part_3", "part_4", "part_11"].includes(name)) return p.hair;
  if (["part_2", "part_8", "part_15"].includes(name)) return SKIN;
  if (["part_10", "part_17"].includes(name)) return p.shoes;
  if (name === "part_19" || name === "arm_L_mesh" || name === "arm_R_mesh") return p.jacket;
  if (name === "part_20") return p.skirt;
  if (name === "part_22") return p.hat ?? p.jacket;
  if (name === "leg_L_mesh" || name === "leg_R_mesh") return p.socks;
  return null;
}

/** Toy-like surface: lit, with a little glow of its own colour so it is not dull in shade. */
const toy = (color: number) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.2 });

const faces = new Map<MemberId, THREE.Texture>();
function faceTexture(id: MemberId): THREE.Texture {
  let tex = faces.get(id);
  if (!tex) {
    tex = new THREE.TextureLoader().load(`/game/models/face-${id}.webp`);
    tex.colorSpace = THREE.SRGBColorSpace;
    // Seen from the front, the model's +x is on the viewer's left, so the picture is mirrored once.
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
    faces.set(id, tex);
  }
  return tex;
}

/** A patch of sphere that hugs the front of the head (the head is an ellipsoid of the given half sizes). */
function faceDecal(id: MemberId, half: THREE.Vector3) {
  const geo = new THREE.SphereGeometry(1, 20, 16, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.78, 1.56);
  const mat = new THREE.MeshBasicMaterial({ map: faceTexture(id), transparent: true, alphaTest: 0.04, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.copy(half).multiplyScalar(1.025);
  mesh.name = "face_decal";
  return mesh;
}

function bow(color: number) {
  const g = new THREE.Group();
  const m = toy(color);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 10), m);
    wing.rotation.z = (s * Math.PI) / 2;
    wing.position.x = s * 0.15;
    g.add(wing);
  }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), m));
  return g;
}

function ornament(kind: "bow" | "flower" | "star", color: number) {
  const m = toy(color);
  if (kind === "flower") {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i += 1) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), m);
      const a = (i / 5) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0);
      g.add(petal);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), toy(0xffc94a)));
    return g;
  }
  if (kind === "star") return new THREE.Mesh(new THREE.OctahedronGeometry(0.09), m);
  return bow(color);
}

/** Dresses a cloned model in the member's colours, face and ornaments. Call once per clone. */
export function applyDesign(model: THREE.Object3D, id: MemberId) {
  const p = PALETTE[id];
  let head: THREE.Mesh | null = null;
  let hair: THREE.Mesh | null = null;
  let hat: THREE.Mesh | null = null;
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (HIDDEN.has(o.name)) {
      o.visible = false;
      return;
    }
    const c = roleColor(o.name, p);
    if (c !== null) o.material = toy(c);
    if (o.name === "part_2") head = o;
    if (o.name === "part_1") hair = o;
    if (o.name === "part_22") hat = o;
  });

  const face = head as THREE.Mesh | null;
  if (face) {
    face.geometry.computeBoundingBox();
    const size = face.geometry.boundingBox!.getSize(new THREE.Vector3());
    face.add(faceDecal(id, size.multiplyScalar(0.5)));
  }

  const crown = hair as THREE.Mesh | null;
  if (crown && p.ornament) {
    crown.geometry.computeBoundingBox();
    const half = crown.geometry.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    if (p.ornament.kind === "bow") {
      for (const s of [-1, 1]) {
        const b = ornament("bow", p.ornament.color);
        b.position.set(s * half.x * 0.78, half.y * 0.78, half.z * 0.1);
        b.rotation.z = -s * 0.5;
        crown.add(b);
      }
    } else {
      // The flower and the star sit on the beret's front-left edge.
      const parent = (hat as THREE.Mesh | null) ?? crown;
      parent.geometry.computeBoundingBox();
      const h = parent.geometry.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const o = ornament(p.ornament.kind, p.ornament.color);
      o.scale.setScalar(2.2);
      o.position.set(-h.x * 0.5, h.y * 0.9, h.z * 0.78);
      o.rotation.x = -0.9;
      parent.add(o);
    }
  }
}
