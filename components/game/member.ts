import * as THREE from "three";

import { PUP_ASPECT, PUP_SCALE, type PuppetState, createPuppet } from "./puppet";

export type MemberId = "woni" | "liv" | "minami" | "may" | "zena";
export const MEMBER_IDS: readonly MemberId[] = ["woni", "liv", "minami", "may", "zena"];
export const MEMBER_NAMES: Record<MemberId, string> = { woni: "원이", liv: "리브", minami: "미나미", may: "메이", zena: "제나" };
export const MEMBER_STORAGE_KEY = "miribom:member";

export const isMemberId = (v: unknown): v is MemberId => typeof v === "string" && (MEMBER_IDS as readonly string[]).includes(v);

/** Character height in world units; the canvas is taller to leave room for an umbrella or balloons. */
const CHAR_UNITS = (185 / 130) * 3.1;
const H = CHAR_UNITS * PUP_SCALE;
const W = H * PUP_ASPECT;

/** The chosen member as an upright, animated cut-out standing in the 3D scene, with a ground shadow. */
export function buildMember(id: MemberId) {
  const group = new THREE.Group();
  const body = new THREE.Group();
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
  let current = id;
  let flip: 1 | -1 = 1;
  return {
    group,
    body,
    /** Kept for the shared animation code; a cut-out has no legs. */
    legs: [] as THREE.Mesh[],
    get id() {
      return current;
    },
    setMember(next: MemberId) {
      if (next === current) return;
      current = next;
      puppet.setMember(next);
    },
    /** Moves the figure one step: walking legs, flowing hair, umbrella or balloons. */
    animate(dt: number, state: PuppetState) {
      puppet.update(dt, state);
      texture.needsUpdate = true;
    },
    /** 1 faces right on screen, -1 left. */
    setFlip(dir: 1 | -1) {
      flip = dir;
      sprite.scale.x = W * flip;
    },
    /** How far the feet are above the surface, so the shadow stays on it. */
    setDrop(drop: number) {
      shadow.position.y = 0.06 - drop;
      const k = 1 / (1 + drop * 0.35);
      shadow.scale.set(k, k, k);
    },
  };
}
