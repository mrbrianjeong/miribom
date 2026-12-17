"use client";

import { Html, useAnimations, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";

import { BUILDINGS, type BuildingId } from "./village-data";
import type { BuildingStatus } from "./village-scene";

const MODEL_BASE = "/game/models";

/** Positions come from the asset pack's world.json (metres, Y up, +Z front). */
const SPOTS: Record<BuildingId, { prefix: string; room: string; center: [number, number, number]; door: [number, number, number]; guide: string }> = {
  library: { prefix: "library", room: "library", center: [-6, 0, -5], door: [-6, 0, -2.7], guide: "woni" },
  shop: { prefix: "shop", room: "shop", center: [-6, 0, 7], door: [-6, 0, 9.3], guide: "liv" },
  cafe: { prefix: "cafe", room: "cafe", center: [-6, 0, 2], door: [-6, 0, 4.3], guide: "may" },
  observatory: { prefix: "observatory", room: "observatory", center: [0, 1.5, -8], door: [0, 1.5, -5.7], guide: "minami" },
  atelier: { prefix: "atelier", room: "atelier", center: [6, 0, -5], door: [6, 0, -2.7], guide: "zena" },
  home: { prefix: "house", room: "house", center: [0, 0, 7], door: [0, 0, 9.3], guide: "sheep" },
};
const SPAWN: [number, number, number] = [0, 0, 3];
/** Where the player stood last, so closing a room puts them back at its door. */
let lastPosition: [number, number, number] = SPAWN;
const BOUNDS = { minX: -13, maxX: 13, minZ: -11, maxZ: 13 };
const BLOCKED: [number, number, number][] = [
  ...Object.values(SPOTS).map((s) => [s.center[0], s.center[2], 2.1] as [number, number, number]),
  [7, 5, 2.1], // harbor
  [6, -11, 2.1], // apartments
];

export type Village3DProps = {
  status: Record<BuildingId, BuildingStatus>;
  hint: BuildingId | null;
  /** Building whose room is open. null shows the town. */
  room: BuildingId | null;
  onEnter: (id: BuildingId) => void;
  reducedMotion: boolean;
  /** Set by the 2D list buttons: walk to this building next. */
  goto: { id: BuildingId; nonce: number } | null;
};

function useClone(url: string) {
  const gltf = useGLTF(url);
  return useMemo(() => ({ scene: SkeletonUtils.clone(gltf.scene) as THREE.Group, animations: gltf.animations }), [gltf]);
}

function Character({
  name,
  position,
  rotationY = 0,
  action = "idle",
  groupRef,
  scale = 1,
}: {
  name: string;
  position?: [number, number, number];
  rotationY?: number;
  action?: string;
  groupRef?: React.RefObject<THREE.Group | null>;
  scale?: number;
}) {
  const { scene, animations } = useClone(`${MODEL_BASE}/characters/${name}.glb`);
  const local = useRef<THREE.Group>(null);
  const ref = groupRef ?? local;
  const { actions } = useAnimations(animations, ref);
  useEffect(() => {
    const a = actions[action] ?? actions.idle;
    a?.reset().fadeIn(0.15).play();
    return () => {
      a?.fadeOut(0.15);
    };
  }, [action, actions]);
  useEffect(() => {
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
      }
    });
  }, [scene]);
  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={scene} />
    </group>
  );
}

function Town({ onBuilding }: { onBuilding: (id: BuildingId) => void }) {
  const gltf = useGLTF(`${MODEL_BASE}/town.glb`);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  useEffect(() => {
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }, [scene]);

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    const name = e.object.name;
    const hit = (Object.entries(SPOTS) as [BuildingId, (typeof SPOTS)[BuildingId]][]).find(([, s]) => name.startsWith(s.prefix));
    if (hit) {
      e.stopPropagation();
      onBuilding(hit[0]);
    }
  };
  return <primitive object={scene} onPointerDown={onDown} />;
}

function Room({ id }: { id: BuildingId }) {
  const spot = SPOTS[id];
  const gltf = useGLTF(`${MODEL_BASE}/rooms/${spot.room}.glb`);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 4.6, 8.4);
    camera.lookAt(0, 1, 0);
  }, [camera, id]);
  return (
    <>
      <primitive object={scene} />
      <Character name={spot.guide} position={[0, 0, -0.6]} action="wave" scale={1.15} />
      <Character name="player" position={[0.2, 0, 2.6]} rotationY={Math.PI} scale={1.05} />
    </>
  );
}

function Labels({ status, hint, reducedMotion }: Pick<Village3DProps, "status" | "hint" | "reducedMotion">) {
  return (
    <>
      {BUILDINGS.map((b) => {
        const s = SPOTS[b.id];
        const st = status[b.id];
        return (
          <Html key={b.id} position={[s.center[0], s.center[1] + 4.4, s.center[2]]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
            <span
              className={
                "flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-neutral-800 shadow-sm ring-1 ring-black/10" +
                (hint === b.id && !reducedMotion ? " motion-safe:animate-bounce" : "")
              }
            >
              {st.locked ? "🔒" : hint === b.id ? "✨" : ""}
              {b.name} {st.collected}/{st.total}
            </span>
          </Html>
        );
      })}
    </>
  );
}

function Player({ onEnter, goto }: Pick<Village3DProps, "onEnter" | "goto">) {
  const group = useRef<THREE.Group>(null);
  const target = useRef<THREE.Vector3 | null>(null);
  const enterId = useRef<BuildingId | null>(null);
  const keys = useRef(new Set<string>());
  const moving = useRef(false);
  const { scene, animations } = useClone(`${MODEL_BASE}/characters/player.glb`);
  const { actions } = useAnimations(animations, group);
  const current = useRef<string>("");
  const { camera, size } = useThree();
  const camTarget = useMemo(() => new THREE.Vector3(), []);

  const play = (name: string) => {
    if (current.current === name) return;
    actions[current.current]?.fadeOut(0.2);
    actions[name]?.reset().fadeIn(0.2).play();
    current.current = name;
  };

  useEffect(() => {
    play("idle");
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    group.current?.position.set(...lastPosition);
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select, [role=dialog]")) return;
      keys.current.add(e.key.toLowerCase());
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!goto) return;
    const s = SPOTS[goto.id];
    target.current = new THREE.Vector3(s.door[0], 0, s.door[2] + 0.4);
    enterId.current = goto.id;
  }, [goto]);

  // Expose tap targets to the ground plane / buildings through a window-level event bus (keeps R3F event wiring simple).
  useEffect(() => {
    const onGround = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; z: number; id?: BuildingId }>).detail;
      if (d.id) {
        const s = SPOTS[d.id];
        target.current = new THREE.Vector3(s.door[0], 0, s.door[2] + 0.4);
        enterId.current = d.id;
      } else {
        target.current = new THREE.Vector3(d.x, 0, d.z);
        enterId.current = null;
      }
    };
    window.addEventListener("village:move", onGround);
    return () => window.removeEventListener("village:move", onGround);
  }, []);

  useFrame((_, dtRaw) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(dtRaw, 0.05);
    const dir = new THREE.Vector3();
    const k = keys.current;
    if (k.has("arrowup") || k.has("w")) dir.z -= 1;
    if (k.has("arrowdown") || k.has("s")) dir.z += 1;
    if (k.has("arrowleft") || k.has("a")) dir.x -= 1;
    if (k.has("arrowright") || k.has("d")) dir.x += 1;
    if (dir.lengthSq() > 0) {
      target.current = null;
      enterId.current = null;
    } else if (target.current) {
      dir.copy(target.current).sub(g.position);
      dir.y = 0;
      if (dir.length() < 0.25) {
        target.current = null;
        if (enterId.current) {
          const id = enterId.current;
          enterId.current = null;
          lastPosition = [g.position.x, 0, g.position.z];
          onEnter(id);
        }
        dir.set(0, 0, 0);
      }
    }
    const isMoving = dir.lengthSq() > 0;
    if (isMoving) {
      dir.normalize();
      const speed = 3.4;
      const next = g.position.clone().addScaledVector(dir, speed * dt);
      next.x = THREE.MathUtils.clamp(next.x, BOUNDS.minX, BOUNDS.maxX);
      next.z = THREE.MathUtils.clamp(next.z, BOUNDS.minZ, BOUNDS.maxZ);
      for (const [bx, bz, r] of BLOCKED) {
        const dx = next.x - bx;
        const dz = next.z - bz;
        const d = Math.hypot(dx, dz);
        // The door sits 2.3 m in front of each centre, so a 2.1 m circle never blocks it.
        if (d < r) {
          next.x = bx + (dx / (d || 1)) * r;
          next.z = bz + (dz / (d || 1)) * r;
        }
      }
      g.position.copy(next);
      lastPosition = [next.x, 0, next.z];
      const yaw = Math.atan2(dir.x, dir.z);
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, g.rotation.y + shortest(yaw - g.rotation.y), 0.25);
    }
    if (isMoving !== moving.current) {
      moving.current = isMoving;
      play(isMoving ? "walk" : "idle");
    }
    // Camera follows from a fixed angle.
    camTarget.set(g.position.x * 0.8, 0, g.position.z * 0.8 + 1);
    const fit = Math.max(1, 1.15 / (size.width / size.height));
    const want = new THREE.Vector3(camTarget.x, 10 * fit, camTarget.z + 11 * fit);
    camera.position.lerp(want, 1 - Math.pow(0.001, dt));
    camera.lookAt(g.position.x * 0.8, 0.6, g.position.z * 0.8 - 0.5);
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

function shortest(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function TownScene(props: Village3DProps) {
  const emit = (detail: { x: number; z: number; id?: BuildingId }) => window.dispatchEvent(new CustomEvent("village:move", { detail }));
  return (
    <>
      <Town onBuilding={(id) => emit({ x: 0, z: 0, id })} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} onPointerDown={(e) => emit({ x: e.point.x, z: e.point.z })} visible={false}>
        <planeGeometry args={[60, 60]} />
        <meshBasicMaterial />
      </mesh>
      <Labels status={props.status} hint={props.hint} reducedMotion={props.reducedMotion} />
      {(Object.keys(SPOTS) as BuildingId[]).map((id) => {
        const s = SPOTS[id];
        return <Character key={id} name={s.guide} position={[s.door[0] + 1.4, s.door[1], s.door[2] + 0.9]} rotationY={Math.PI * 0.15} />;
      })}
      <Player onEnter={props.onEnter} goto={props.goto} />
    </>
  );
}

export default function Village3D(props: Village3DProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 14, 16], fov: 50, near: 0.1, far: 120 }}
      className="touch-none"
      aria-label="3D 미리봄 마을. 건물을 누르거나 방향키로 걸어서 들어갈 수 있어요."
    >
      <color attach="background" args={["#cfe9ff"]} />
      <fog attach="fog" args={["#cfe9ff", 30, 70]} />
      <hemisphereLight args={["#ffffff", "#e8f0d8", 2.2]} />
      <ambientLight intensity={1.6} />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <Suspense fallback={null}>
        {props.room ? <Room id={props.room} /> : <TownScene {...props} />}
      </Suspense>
    </Canvas>
  );
}
