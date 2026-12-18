import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { applyDesign } from "./member-design";
import { PUP_ASPECT, PUP_SCALE, type PuppetState, createPuppet } from "./puppet";

export type MemberId = "woni" | "liv" | "minami" | "may" | "zena";
export const MEMBER_IDS: readonly MemberId[] = ["woni", "liv", "minami", "may", "zena"];
export const MEMBER_NAMES: Record<MemberId, string> = { woni: "원이", liv: "리브", minami: "미나미", may: "메이", zena: "제나" };
export const MEMBER_STORAGE_KEY = "miribom:member";

export const isMemberId = (v: unknown): v is MemberId => typeof v === "string" && (MEMBER_IDS as readonly string[]).includes(v);

/** Character height in world units. */
const CHAR_UNITS = (185 / 130) * 3.1;
/** The cut-out fallback is drawn into a taller canvas, leaving room above for an umbrella. */
const H = CHAR_UNITS * PUP_SCALE;
const W = H * PUP_ASPECT;

/** Canopy colours, matching each member's outfit. */
const UMBRELLA: Record<MemberId, number> = {
  woni: 0x8fd39a,
  liv: 0x9a86e0,
  minami: 0x8fb8f0,
  may: 0xf6cf63,
  zena: 0xc3a3ef,
};

/** What the world tells the figure each frame, on top of the cut-out's own state. */
export type MemberMotion = PuppetState & {
  /** Vertical speed in world units per second: positive while rising, negative while falling. */
  vy?: number;
  /** Sit down on the ground. */
  sit?: boolean;
  /** Wave at the viewer. */
  greet?: boolean;
};

type Loaded = { scene: THREE.Object3D; clips: THREE.AnimationClip[] };
const cache = new Map<MemberId, Promise<Loaded>>();

/** Loads each member's toy-block model once; later calls reuse it. */
function loadModel(id: MemberId): Promise<Loaded> {
  let p = cache.get(id);
  if (!p) {
    p = new GLTFLoader().loadAsync(`/game/models/${id}.glb`).then((gltf) => ({ scene: gltf.scene, clips: gltf.animations }));
    // A failed load is not cached, so a later visit can try again.
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

function buildUmbrella(color: number) {
  const g = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 0.42, 10, 1, true),
    new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
  );
  canopy.position.y = 0.95;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a4a }));
  stick.position.y = 0.45;
  g.add(canopy, stick);
  g.visible = false;
  return { group: g, canopy };
}

const smooth = (current: number, target: number, rate: number, dt: number) => current + (target - current) * Math.min(1, dt * rate);

/**
 * The chosen member as a 3D toy-block figure with a ground shadow. It turns to face where it walks
 * (the caller rotates `group`), blends idle, walk and run by speed, leans into its stride and opens
 * an umbrella in the air. Until the model has loaded, or if it cannot load, the animated cut-out stands in.
 */
export function buildMember(id: MemberId) {
  const group = new THREE.Group();
  /** Squash, stretch and bob from the caller go here. */
  const body = new THREE.Group();
  /** Lean and sway are ours. */
  const pose = new THREE.Group();
  body.add(pose);

  const puppet = createPuppet(id);
  const texture = new THREE.CanvasTexture(puppet.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.4, transparent: false }));
  sprite.center.set(0.5, 0.02);
  sprite.scale.set(W, H, 1);
  body.add(sprite);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  group.add(shadow, body);

  const umbrella = buildUmbrella(UMBRELLA[id]);
  pose.add(umbrella.group);

  let current = id;
  let model: THREE.Object3D | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  type Name = "idle" | "walk" | "run" | "sit" | "wave";
  let actions: Partial<Record<Name, THREE.AnimationAction>> = {};
  let speedSmooth = 0;
  let airSmooth = 0;
  let sitSmooth = 0;
  let waveSmooth = 0;
  let pitchSmooth = 0;
  let phase = 0;
  let t = 0;
  let disposed = false;

  const attach = (who: MemberId) => {
    loadModel(who).then(
      ({ scene, clips }) => {
        if (disposed || who !== current) return;
        if (model) pose.remove(model);
        mixer?.stopAllAction();
        const m = scene.clone(true);
        m.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.material = new THREE.MeshLambertMaterial({ vertexColors: true });
            o.castShadow = true;
          }
        });
        // Rescene look: the member's colours, drawn face and ornaments on top of the same moving body.
        applyDesign(m, who);
        // Fit the model to the character height with its feet on the ground.
        const box = new THREE.Box3().setFromObject(m);
        const size = box.getSize(new THREE.Vector3());
        const k = CHAR_UNITS / Math.max(0.01, size.y);
        m.scale.setScalar(k);
        m.position.y = -box.min.y * k;
        pose.add(m);
        model = m;
        umbrella.group.position.set(0.38 * (CHAR_UNITS / 2.2), CHAR_UNITS * 0.78, 0);
        umbrella.group.scale.setScalar(CHAR_UNITS / 2.6);

        mixer = new THREE.AnimationMixer(m);
        const clip = (name: string) => clips.find((c) => c.name === name);
        actions = {};
        for (const name of ["idle", "walk", "run", "sit", "wave"] as const) {
          const c = clip(name);
          if (!c) continue;
          const a = mixer.clipAction(c);
          a.setEffectiveWeight(name === "idle" ? 1 : 0);
          a.play();
          actions[name] = a;
        }
        sprite.visible = false;
      },
      () => {
        // Keep the cut-out when the model cannot load.
      },
    );
  };
  attach(id);

  return {
    group,
    body,
    /** Kept for the shared animation code; limbs are driven by the model's own clips. */
    legs: [] as THREE.Mesh[],
    get id() {
      return current;
    },
    setMember(next: MemberId) {
      if (next === current) return;
      current = next;
      puppet.setMember(next);
      (umbrella.canopy.material as THREE.MeshLambertMaterial).color.setHex(UMBRELLA[next]);
      attach(next);
    },
    /**
     * Moves the figure one step. `speed` is 0 standing still to 1 at full speed: below about half it
     * walks, above that it runs. In the air it opens an umbrella.
     */
    animate(dt: number, state: MemberMotion) {
      t += dt;
      const sitting = !!state.sit && !state.air && state.speed < 0.05;
      speedSmooth = smooth(speedSmooth, state.air || sitting ? 0 : state.speed, 10, dt);
      airSmooth = smooth(airSmooth, state.air ? 1 : 0, 12, dt);
      sitSmooth = smooth(sitSmooth, sitting ? 1 : 0, 6, dt);
      waveSmooth = smooth(waveSmooth, state.greet && !sitting && !state.air && speedSmooth < 0.1 ? 1 : 0, 8, dt);
      umbrella.group.visible = state.accessory === "umbrella" && airSmooth > 0.3;

      if (!model || !mixer) {
        puppet.update(dt, state);
        texture.needsUpdate = true;
        return;
      }
      const s = speedSmooth;
      const walkW = s < 0.5 ? s * 2 : 2 - s * 2;
      const runW = s < 0.5 ? 0 : (s - 0.5) * 2;
      // Sitting and waving take over from the moving clips; the rest share what is left.
      const rest = Math.max(0, 1 - sitSmooth - waveSmooth);
      actions.idle?.setEffectiveWeight(Math.max(0, 1 - s * 2) * rest);
      actions.walk?.setEffectiveWeight(Math.max(0, walkW) * rest);
      actions.run?.setEffectiveWeight(Math.max(0, runW) * rest);
      actions.sit?.setEffectiveWeight(sitSmooth);
      actions.wave?.setEffectiveWeight(waveSmooth);
      // Faster legs at higher speed, so feet do not slide.
      const rate = 0.9 + s * 1.1;
      if (actions.walk) actions.walk.timeScale = rate;
      if (actions.run) actions.run.timeScale = rate;
      mixer.update(dt);

      // Lean into the stride, sway with each step and breathe while standing.
      phase += dt * (4 + s * 10);
      // Jumping, the head tips back toward the sky while rising and forward toward the ground while falling.
      const vy = state.vy ?? 0;
      const airPitch = airSmooth * (vy > 0.5 ? -0.34 : vy < -0.5 ? 0.14 : -0.05);
      pitchSmooth = smooth(pitchSmooth, s * 0.16 + airPitch, 9, dt);
      pose.rotation.x = pitchSmooth;
      // Seated, the hips come down onto the ground.
      pose.position.y = -sitSmooth * CHAR_UNITS * 0.17;
      pose.rotation.z = Math.sin(phase) * 0.05 * s;
      const breathe = 1 + Math.sin(t * 2.4) * 0.015 * (1 - s);
      pose.scale.set(1, breathe, 1);
      umbrella.group.rotation.z = Math.sin(t * 3) * 0.12;
    },
    /** The 3D figure turns to face its direction, so a left/right mirror only applies to the cut-out. */
    setFlip(dir: 1 | -1) {
      sprite.scale.x = W * dir;
    },
    /** How far the feet are above the surface, so the shadow stays on it. */
    setDrop(drop: number) {
      shadow.position.y = 0.06 - drop;
      const k = 1 / (1 + drop * 0.35);
      shadow.scale.set(k, k, k);
    },
    dispose() {
      disposed = true;
      mixer?.stopAllAction();
    },
  };
}
