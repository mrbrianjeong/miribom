import type { MemberId } from "./member";

/** Source art is 130x185. The puppet works at 2x and leaves headroom above for an umbrella or balloons. */
const SRC_W = 130;
const SRC_H = 185;
const SC = 2;
export const CHAR_W = SRC_W * SC;
export const CHAR_H = SRC_H * SC;
export const PUP_W = 300;
export const PUP_H = 660;
const OX = (PUP_W - CHAR_W) / 2;
const OY = PUP_H - CHAR_H;
/** Where the skirt ends and the legs begin, as a fraction of the height. */
const LEG_Y = 0.79;
/** Whole canvas height / character height: scale factor to keep the character the size the caller meant. */
export const PUP_SCALE = PUP_H / CHAR_H;
export const PUP_ASPECT = PUP_W / PUP_H;

export type Accessory = "none" | "umbrella" | "balloons";
export type PuppetState = { speed: number; air: boolean; accessory: Accessory };

const THEME: Record<MemberId, { a: string; b: string }> = {
  woni: { a: "#5fbf6a", b: "#fff4d6" },
  liv: { a: "#6b4fc2", b: "#f3e8ff" },
  minami: { a: "#4a7be0", b: "#ffffff" },
  may: { a: "#f2b72b", b: "#fff7dc" },
  zena: { a: "#9b6fd8", b: "#f6e9ff" },
};

const images = new Map<MemberId, HTMLImageElement>();
function imageOf(id: MemberId): HTMLImageElement {
  let img = images.get(id);
  if (!img) {
    img = new Image();
    img.src = `/game/guides/${id}-cut.webp`;
    images.set(id, img);
  }
  return img;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Brings one still picture to life: it breathes, leans, swings its legs when walking, lets hair and skirt
 * flow, and holds an umbrella or balloons that sway. Draws into its own canvas every update.
 */
export function createPuppet(initial: MemberId) {
  const canvas = document.createElement("canvas");
  canvas.width = PUP_W;
  canvas.height = PUP_H;
  const ctx = canvas.getContext("2d");
  let id = initial;
  let t = Math.random() * 10;
  let phase = 0;
  let speedSmooth = 0;
  let airSmooth = 0;

  function drawUmbrella(bx: number, by: number, theme: { a: string; b: string }) {
    if (!ctx) return;
    const sway = Math.sin(t * 3.1) * 0.13 + Math.sin(t * 7.3) * 0.02;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(sway);
    ctx.strokeStyle = "#6b4a30";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -178);
    ctx.stroke();
    const flutter = 1 + Math.sin(t * 9) * 0.025;
    const R = 124 * flutter;
    const topY = -178;
    for (let i = 0; i < 6; i += 1) {
      const a0 = Math.PI + (i / 6) * Math.PI;
      const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(0, topY + 26);
      ctx.ellipse(0, topY + 26, R, 82, 0, a0, a1);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? theme.b : theme.a;
      ctx.fill();
    }
    // scalloped rim
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const x0 = -R + (i * 2 * R) / 6;
      ctx.beginPath();
      ctx.arc(x0 + R / 6, topY + 26, R / 6, 0, Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = theme.a;
    ctx.beginPath();
    ctx.arc(0, topY - 56, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBalloons(bx: number, by: number, theme: { a: string; b: string }) {
    if (!ctx) return;
    const colors = [theme.a, "#ff7aa8", "#ffd34d"];
    for (let i = 0; i < 3; i += 1) {
      const sway = Math.sin(t * 2.4 + i * 1.7) * 0.12;
      const len = 190 + i * 26 - (i === 1 ? 0 : 8);
      const ang = (i - 1) * 0.32 + sway;
      const ex = bx + Math.sin(ang) * len;
      const ey = by - Math.cos(ang) * len;
      ctx.strokeStyle = "rgba(60,60,60,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + Math.sin(ang) * len * 0.4 + Math.sin(t * 5 + i) * 6, by - len * 0.5, ex, ey);
      ctx.stroke();
      const bob = Math.sin(t * 3 + i * 2) * 5;
      ctx.save();
      ctx.translate(ex, ey - 46 + bob);
      ctx.rotate(sway);
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 48);
      ctx.lineTo(-7, 60);
      ctx.lineTo(7, 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.ellipse(-13, -18, 9, 15, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return {
    canvas,
    get id() {
      return id;
    },
    setMember(next: MemberId) {
      id = next;
    },
    update(dt: number, state: PuppetState) {
      if (!ctx) return;
      t += dt;
      speedSmooth += (state.speed - speedSmooth) * Math.min(1, dt * 10);
      airSmooth += ((state.air ? 1 : 0) - airSmooth) * Math.min(1, dt * 12);
      phase += dt * (5 + speedSmooth * 9);
      const img = imageOf(id);
      ctx.clearRect(0, 0, PUP_W, PUP_H);
      if (!img.complete || img.naturalWidth === 0) return;
      const theme = THEME[id];
      const sp = speedSmooth;
      const air = airSmooth;

      // Accessory first, so the handle and strings slip behind the hair.
      const baseX = OX + CHAR_W * 0.5 + Math.sin(t * 2) * 2;
      const baseY = OY + CHAR_H * 0.11;
      if (state.accessory === "umbrella") drawUmbrella(baseX, baseY, theme);
      else if (state.accessory === "balloons") drawBalloons(baseX, baseY + 6, theme);

      // Body: breathing, bob while walking, a lean that follows the stride.
      const breathe = 1 + Math.sin(t * 2.4) * 0.012;
      const bob = Math.abs(Math.sin(phase)) * 5 * sp * (1 - air);
      const lean = Math.sin(phase) * 0.04 * sp + Math.sin(t * 1.7) * 0.012 + air * Math.sin(t * 4) * 0.035;
      ctx.save();
      ctx.translate(OX + CHAR_W / 2, OY + CHAR_H - bob);
      ctx.rotate(lean);
      ctx.scale(1, breathe);
      ctx.translate(-CHAR_W / 2, -CHAR_H);

      // Upper body in thin strips so hair and skirt can flow.
      const legY = Math.floor(SRC_H * LEG_Y);
      const flow = 1.2 + sp * 2.6 + air * 1.6;
      for (let sy = 0; sy < legY + 2; sy += 1) {
        const w = smooth(0.28, 0.8, sy / SRC_H);
        const off = Math.sin(t * 4.2 + sy * 0.09) * w * flow * SC * 0.7 - sp * w * 2;
        ctx.drawImage(img, 0, sy, SRC_W, 1, off, sy * SC, CHAR_W, SC + 0.7);
      }

      // Legs swing from the hip; in the air they tuck.
      const pivotX = CHAR_W / 2;
      const pivotY = legY * SC;
      const swing = Math.sin(phase) * 0.5 * sp * (1 - air) + air * 0.28;
      for (const side of [-1, 1] as const) {
        ctx.save();
        const lift = Math.max(0, side * Math.sin(phase)) * 7 * sp * (1 - air) + air * 5;
        ctx.translate(pivotX, pivotY - lift);
        ctx.rotate(side * swing);
        ctx.translate(-pivotX, -pivotY);
        ctx.beginPath();
        if (side === -1) ctx.rect(0, pivotY - 2, pivotX, CHAR_H - pivotY + 8);
        else ctx.rect(pivotX, pivotY - 2, CHAR_W - pivotX, CHAR_H - pivotY + 8);
        ctx.clip();
        ctx.drawImage(img, 0, 0, SRC_W, SRC_H, 0, 0, CHAR_W, CHAR_H);
        ctx.restore();
      }
      ctx.restore();
    },
  };
}

export type Puppet = ReturnType<typeof createPuppet>;

/** Draws the puppet standing with its feet at (cx, feetY), where `charH` is the character's own height on screen. */
export function drawPuppet(ctx: CanvasRenderingContext2D, p: Puppet, cx: number, feetY: number, charH: number) {
  const h = charH * PUP_SCALE;
  const w = h * PUP_ASPECT;
  ctx.drawImage(p.canvas, cx - w / 2, feetY - h, w, h);
}
