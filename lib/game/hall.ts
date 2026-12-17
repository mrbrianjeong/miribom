/** Castle hall: a flat room you walk and jump in. Pure movement and interaction, the view only draws it. */

export const HALL = { minX: -13, maxX: 13, minZ: -17, maxZ: 15 };
export const HALL_WALKER_R = 0.7;
export const HALL_SPEED = 8;
export const HALL_JUMP = 8.5;
export const HALL_GRAVITY = 24;
export const EXIT = { x: 0, z: 14 };
export const EXIT_REACH = 3.2;
export const PEDESTAL_REACH = 4;

export type HallCircle = { x: number; z: number; r: number };

/** Two rows of pillars along the aisle. */
export const PILLARS: HallCircle[] = [-8, -2, 4, 10].flatMap((z) => [
  { x: -7.5, z, r: 1.1 },
  { x: 7.5, z, r: 1.1 },
]);

/** Card stands in front of the throne, one per card (up to three). */
export function pedestalSpots(count: number): HallCircle[] {
  const xs = count === 1 ? [0] : count === 2 ? [-4.2, 4.2] : [-6, 0, 6];
  return xs.slice(0, count).map((x) => ({ x, z: -11.5, r: 1.3 }));
}

export type HallWalker = { x: number; y: number; z: number; vy: number; yaw: number; grounded: boolean; moving: boolean };

export function initHallWalker(): HallWalker {
  return { x: 0, y: 0, z: 9.5, vy: 0, yaw: Math.PI, grounded: true, moving: false };
}

export function stepHall(w: HallWalker, input: { mx: number; mz: number; jump: boolean }, dt: number, solids: readonly HallCircle[]): HallWalker {
  const len = Math.hypot(input.mx, input.mz);
  const nx = len > 1 ? input.mx / len : input.mx;
  const nz = len > 1 ? input.mz / len : input.mz;
  let x = w.x + nx * HALL_SPEED * dt;
  let z = w.z + nz * HALL_SPEED * dt;
  x = Math.min(HALL.maxX - HALL_WALKER_R, Math.max(HALL.minX + HALL_WALKER_R, x));
  z = Math.min(HALL.maxZ - HALL_WALKER_R, Math.max(HALL.minZ + HALL_WALKER_R, z));
  for (const o of [...PILLARS, ...solids]) {
    const dx = x - o.x;
    const dz = z - o.z;
    const d = Math.hypot(dx, dz);
    const min = o.r + HALL_WALKER_R;
    if (d < min) {
      x = d === 0 ? o.x + min : o.x + (dx / d) * min;
      z = d === 0 ? o.z : o.z + (dz / d) * min;
    }
  }
  let vy = w.vy;
  let y = w.y;
  let grounded = w.grounded;
  if (input.jump && grounded) {
    vy = HALL_JUMP;
    grounded = false;
  }
  if (!grounded) {
    vy -= HALL_GRAVITY * dt;
    y += vy * dt;
    if (y <= 0) {
      y = 0;
      vy = 0;
      grounded = true;
    }
  }
  return { x, y, z, vy, yaw: len > 0.05 ? Math.atan2(nx, nz) : w.yaw, grounded, moving: len > 0.05 };
}

/** Index of the pedestal in reach, or -1. */
export function pedestalInReach(w: Pick<HallWalker, "x" | "z">, spots: readonly HallCircle[]): number {
  let best = -1;
  let bestD = PEDESTAL_REACH;
  spots.forEach((s, i) => {
    const d = Math.hypot(w.x - s.x, w.z - s.z);
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

export function atExit(w: Pick<HallWalker, "x" | "z">): boolean {
  return Math.hypot(w.x - EXIT.x, w.z - EXIT.z) <= EXIT_REACH;
}
