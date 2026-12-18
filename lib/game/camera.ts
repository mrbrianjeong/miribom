// First-person view rules: field of view, snap turns, head bob, vignette and the compass.
// Pure functions. The view reads these numbers and draws.

export const FOV_MIN = 60;
export const FOV_MAX = 90;
export const FOV_DEFAULT = 75;
export const PITCH_LIMIT = (25 * Math.PI) / 180;
export const SNAP_STEP = Math.PI / 4;
/** Seconds a snap turn takes to settle. */
export const SNAP_TIME = 0.12;
export const EYE_HEIGHT = 1.6;
/** Head bob peak, in meters. Kept tiny on purpose. */
export const BOB_AMPLITUDE = 0.025;

export type ViewSettings = {
  fov: number;
  vignette: boolean;
  headBob: boolean;
  snapTurn: boolean;
  slowWalk: boolean;
};

/** Reduced motion turns the head bob off and makes snap turns the default. */
export function defaultViewSettings(reducedMotion: boolean): ViewSettings {
  return { fov: FOV_DEFAULT, vignette: true, headBob: !reducedMotion, snapTurn: reducedMotion, slowWalk: false };
}

export const clampFov = (fov: number) => (Number.isFinite(fov) ? Math.min(FOV_MAX, Math.max(FOV_MIN, Math.round(fov))) : FOV_DEFAULT);
export const clampPitch = (p: number) => Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, p));

/** Saved settings from storage, repaired field by field. Falls back to the defaults. */
export function parseViewSettings(raw: unknown, reducedMotion: boolean): ViewSettings {
  const base = defaultViewSettings(reducedMotion);
  if (typeof raw !== "object" || raw === null) return base;
  const o = raw as Record<string, unknown>;
  const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
  const out: ViewSettings = {
    fov: typeof o.fov === "number" ? clampFov(o.fov) : base.fov,
    vignette: bool(o.vignette, base.vignette),
    headBob: bool(o.headBob, base.headBob),
    snapTurn: bool(o.snapTurn, base.snapTurn),
    slowWalk: bool(o.slowWalk, base.slowWalk),
  };
  // Reduced motion always wins over a stale saved value for the bob.
  return reducedMotion ? { ...out, headBob: false } : out;
}

export function normalizeAngle(a: number): number {
  let d = a % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

/** The yaw one 45 degree step to the left (dir 1) or right (dir -1), snapped to the 45 degree grid. */
export function snapTarget(yaw: number, dir: 1 | -1): number {
  const cells = Math.round(yaw / SNAP_STEP);
  const onGrid = Math.abs(yaw - cells * SNAP_STEP) < 1e-6;
  return (onGrid ? cells + dir : dir > 0 ? Math.ceil(yaw / SNAP_STEP) : Math.floor(yaw / SNAP_STEP)) * SNAP_STEP;
}

/** Ease `yaw` toward `target` so the turn settles in about SNAP_TIME. */
export function easeYaw(yaw: number, target: number, dt: number): number {
  const d = target - yaw;
  if (Math.abs(d) < 1e-4) return target;
  const k = 1 - Math.exp((-dt * 5) / SNAP_TIME);
  return yaw + d * k;
}

/** Vertical eye offset while walking. Zero when disabled or standing still. */
export function headBob(stride: number, speed: number, enabled: boolean): number {
  if (!enabled || speed < 0.05) return 0;
  const ratio = Math.min(1, speed / 5.6);
  return Math.sin(stride * 4.2) * BOB_AMPLITUDE * (0.5 + ratio * 0.5);
}

/** Edge darkening 0..1. Grows with how fast the view turns and a little with walking speed. */
export function vignetteAmount(turnRate: number, speed: number, enabled: boolean): number {
  if (!enabled) return 0;
  const t = Math.min(1, Math.abs(turnRate) / (Math.PI * 1.2));
  const w = Math.min(1, speed / 5.6) * 0.25;
  return Math.min(1, 0.12 + t * 0.7 + w);
}

/** Bearing in degrees clockwise from north (0..360) of a yaw. */
export function headingDeg(yaw: number): number {
  return (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
}

const POINTS = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"] as const;
export const compassLabel = (yaw: number) => POINTS[Math.round(headingDeg(yaw) / 45) % 8];

/**
 * Horizontal position on the compass strip, -1..1 (0 center), for something at `rel`
 * radians to the left of the view center. `null` when off the strip.
 */
export function compassX(rel: number, span = Math.PI): number | null {
  const x = -rel / (span / 2);
  return Math.abs(x) <= 1 ? x : null;
}
