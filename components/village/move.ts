// Pure movement rules for the walker on the village map. All coordinates are in the
// map picture's own pixels (1600 x 675), so they do not depend on the screen size.

export type Point = { x: number; y: number };
export type Circle = Point & { r: number };
export type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

export const WORLD = { width: 1600, height: 675 } as const;
/** Where the walker may stand. Keeps the feet away from the picture's edge. */
export const WALK_BOUNDS: Bounds = { minX: 30, maxX: WORLD.width - 30, minY: 150, maxY: WORLD.height - 20 };
/** Walking speed in picture pixels per second. */
export const WALK_SPEED = 300;
/** How close counts as "at the door", in picture pixels. */
export const DOOR_REACH = 14;

export function clampTo(p: Point, b: Bounds): Point {
  return { x: Math.min(b.maxX, Math.max(b.minX, p.x)), y: Math.min(b.maxY, Math.max(b.minY, p.y)) };
}

/** Pushes a point out of every circle it is inside, along the line from the circle's centre. */
export function pushOut(p: Point, obstacles: readonly Circle[]): Point {
  let out = p;
  for (const o of obstacles) {
    const dx = out.x - o.x;
    const dy = out.y - o.y;
    const d = Math.hypot(dx, dy);
    if (d < o.r) {
      // Standing exactly on the centre: leave towards the viewer (down).
      const [ux, uy] = d === 0 ? [0, 1] : [dx / d, dy / d];
      out = { x: o.x + ux * o.r, y: o.y + uy * o.r };
    }
  }
  return out;
}

/** A tapped point turned into somewhere the walker can really stand. */
export function resolveTarget(tap: Point, bounds: Bounds, obstacles: readonly Circle[]): Point {
  const inside = (p: Point) => p.x >= bounds.minX && p.x <= bounds.maxX && p.y >= bounds.minY && p.y <= bounds.maxY;
  const free = (p: Point) => obstacles.every((o) => Math.hypot(p.x - o.x, p.y - o.y) >= o.r - 0.001);
  const first = pushOut(clampTo(tap, bounds), obstacles);
  if (inside(first)) return first;
  // A circle near the edge pushed the point out of bounds: look around its rim for the closest spot that is free.
  const base = clampTo(tap, bounds);
  let best: Point | null = null;
  let bestD = Infinity;
  for (const o of obstacles) {
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2;
      const c = { x: o.x + Math.cos(a) * (o.r + 0.01), y: o.y + Math.sin(a) * (o.r + 0.01) };
      const d = Math.hypot(c.x - base.x, c.y - base.y);
      if (inside(c) && free(c) && d < bestD) {
        best = c;
        bestD = d;
      }
    }
  }
  return best ?? clampTo(first, bounds);
}

export type Step = { pos: Point; arrived: boolean; /** -1 left, 1 right, 0 unchanged. */ facing: -1 | 0 | 1 };

/** One frame of walking in a straight line towards `target`. */
export function stepToward(pos: Point, target: Point, dtSeconds: number, bounds: Bounds, obstacles: readonly Circle[], speed = WALK_SPEED): Step {
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const dist = Math.hypot(dx, dy);
  const reach = speed * dtSeconds;
  const facing: -1 | 0 | 1 = Math.abs(dx) < 0.5 ? 0 : dx < 0 ? -1 : 1;
  if (dist <= Math.max(reach, DOOR_REACH * 0.25)) return { pos: { ...target }, arrived: true, facing };
  const next = { x: pos.x + (dx / dist) * reach, y: pos.y + (dy / dist) * reach };
  return { pos: pushOut(clampTo(next, bounds), obstacles), arrived: false, facing };
}

/** Seconds a straight walk takes, used to time the travel scene. */
export function walkSeconds(from: Point, to: Point, speed = WALK_SPEED): number {
  return Math.hypot(to.x - from.x, to.y - from.y) / speed;
}

/** Camera left edge, in screen pixels, that keeps `focusX` (picture px) centred without leaving the picture. */
export function cameraLeft(focusX: number, scale: number, viewWidth: number): number {
  const worldWidth = WORLD.width * scale;
  if (worldWidth <= viewWidth) return 0;
  return Math.min(worldWidth - viewWidth, Math.max(0, focusX * scale - viewWidth / 2));
}

/** A tap on the screen turned into picture coordinates. */
export function screenToWorld(clientX: number, clientY: number, box: { left: number; top: number }, cameraPx: number, scale: number): Point {
  return { x: (clientX - box.left + cameraPx) / scale, y: (clientY - box.top) / scale };
}

/** The building door nearest to the walker within `reach` picture pixels, if any. */
export function doorWithin<T extends { door: Point }>(pos: Point, items: readonly T[], reach: number): T | null {
  let best: T | null = null;
  let bestD = reach;
  for (const it of items) {
    const d = Math.hypot(it.door.x - pos.x, it.door.y - pos.y);
    if (d <= bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}
