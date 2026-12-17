// 광산철도 캔버스 그림. 시뮬레이션 상태만 읽고 아무것도 바꾸지 않는다(입자 상태만 fx에 둔다).
import {
  heightAt,
  nextHazard,
  terrainAt,
  type CartState,
  type Hazard,
  type Layout,
  type MineConfig,
  type Piece,
} from "@/lib/quest/minecart";

export type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };

export type Fx = {
  sparks: Spark[];
  shake: number;
  flash: number; // 0..1 붉은 어두워짐
  landSquash: number;
  checkpointGlow: number;
  gemPop: number;
  /** 움직임 줄이기에서 정적 불꽃 아이콘을 보여 줄 남은 시간 */
  staticSpark: number;
  lastClackX: number;
};

export const newFx = (): Fx => ({
  sparks: [],
  shake: 0,
  flash: 0,
  landSquash: 0,
  checkpointGlow: 0,
  gemPop: 0,
  staticSpark: 0,
  lastClackX: 0,
});

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

export const AHEAD_UNITS = 16;
const LANE = 0.2; // 분기 길 간격(화면 높이 비율의 절반 단위)

/** 분기 구간에서 카트가 서 있는 길의 세로 이동(−1 위, +1 아래, 0 한 길). */
function laneOffset(layout: Layout, x: number, choice: 0 | 1, forkIdx: number): number {
  const seg = layout.segments.find((s) => s.kind === "switch" && s.index === forkIdx);
  if (!seg || seg.kind !== "switch") return 0;
  const dir = choice === 0 ? -1 : 1;
  const ramp = 3;
  return dir * smooth((x - seg.forkAt) / ramp) * smooth((seg.end - x) / ramp);
}

export type DrawArgs = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  layout: Layout;
  cfg: MineConfig;
  state: CartState;
  fx: Fx;
  time: number;
  reducedMotion: boolean;
  hazard: Hazard | null;
};

export function drawScene(a: DrawArgs) {
  const { ctx, w, h, layout, state, fx, reducedMotion } = a;
  const calm = reducedMotion;
  const pxu = (w * 0.72) / AHEAD_UNITS;
  const cartX = w * 0.28;
  const cx = state.x;
  const shakeX = calm ? 0 : (Math.random() - 0.5) * fx.shake * 8;
  const shakeY = calm ? 0 : (Math.random() - 0.5) * fx.shake * 6 + (state.v > 8 ? Math.sin(a.time * 60) * 0.8 : 0);

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(shakeX, shakeY);

  // ---------- 배경
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b0a1f");
  bg.addColorStop(0.6, "#1a1538");
  bg.addColorStop(1, "#06050f");
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, w + 40, h + 40);

  const para = calm ? 0 : 1;
  drawCrystalLayer(ctx, w, h, cx * 0.12 * para, 0.35, "#3a3270", 7, 1);
  drawCrystalLayer(ctx, w, h, cx * 0.3 * para, 0.5, "#5a4aa6", 9, 2);
  drawLanterns(ctx, w, h, cx * 0.55 * para, a.time, calm);

  // ---------- 레일
  const baseY = h * 0.66;
  const hOff = (x: number) => -(heightAt(layout, x, state.choices) - heightAt(layout, cx, state.choices)) * pxu * 3;
  const xs = (x: number) => cartX + (x - cx) * pxu;
  const sepRail = Math.max(10, h * 0.055); // 위 레일(왼쪽 바퀴)과 아래 레일(오른쪽 바퀴) 간격
  const laneSpread = h * LANE;
  const forkSeg = layout.segments.find((s) => s.kind === "switch" && cx > s.start - AHEAD_UNITS * 1 && cx < s.end + 6);

  const x0 = cx - cartX / pxu - 1;
  const x1 = cx + (w - cartX) / pxu + 1;

  // 땅(어두운 바닥)
  ctx.fillStyle = "#0a0816";
  ctx.beginPath();
  ctx.moveTo(-20, h + 20);
  for (let x = x0; x <= x1; x += 0.5) ctx.lineTo(xs(x), baseY + sepRail + 18 + hOff(x));
  ctx.lineTo(w + 20, h + 20);
  ctx.closePath();
  ctx.fill();

  type RailPiece = { piece: Piece; start: number; end: number; key: string };
  const drawLane = (pieces: RailPiece[], yShift: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    // 침목
    ctx.strokeStyle = "#4a3b2a";
    ctx.lineWidth = 3;
    const sx = Math.floor(x0 / 1.2) * 1.2;
    for (let x = sx; x < x1; x += 1.2) {
      const t = pieces.find((pc) => x >= pc.start && x < pc.end);
      if (!t) continue;
      const bothGap = t.piece.left === "gap" && t.piece.right === "gap";
      if (bothGap) continue;
      const y = baseY + yShift + hOff(x);
      ctx.beginPath();
      ctx.moveTo(xs(x), y - sepRail * 0.15);
      ctx.lineTo(xs(x) - 4, y + sepRail * 1.15);
      ctx.stroke();
    }
    for (const side of ["left", "right"] as const) {
      const dy = side === "left" ? 0 : sepRail;
      for (const pc of pieces) {
        if (pc.end < x0 || pc.start > x1) continue;
        const gap = pc.piece[side] === "gap";
        const slope = pc.piece.slope ?? 0;
        const y = (x: number) => baseY + yShift + dy + hOff(x);
        if (gap) {
          // 끊어진 레일: 양 끝만 남기고 붉게 점멸
          const blink = !calm && Math.floor(a.time * 6) % 2 === 0;
          const warn = a.hazard && a.hazard.start <= pc.end + 0.01 && a.hazard.end >= pc.start - 0.01;
          ctx.strokeStyle = warn && blink ? "#ff4d4d" : "#7b5a5a";
          ctx.lineWidth = 3;
          ctx.setLineDash([3, 5]);
          ctx.beginPath();
          ctx.moveTo(xs(pc.start), y(pc.start));
          ctx.lineTo(xs(pc.start) + 10, y(pc.start) + 4);
          ctx.moveTo(xs(pc.end), y(pc.end));
          ctx.lineTo(xs(pc.end) - 10, y(pc.end) + 4);
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }
        ctx.strokeStyle = slope > 0 ? "#d9a441" : slope < 0 ? "#8fd0ff" : "#c8c3d8";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        const from = Math.max(pc.start, x0);
        const to = Math.min(pc.end, x1);
        for (let x = from; x <= to + 0.001; x += 0.5) {
          if (x === from) ctx.moveTo(xs(x), y(x));
          else ctx.lineTo(xs(x), y(x));
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  };

  // 구멍 아래 어둠
  for (const seg of layout.segments) {
    const pieces: Piece[] = seg.kind === "switch" ? [] : [seg];
    void pieces;
  }

  // 레일 그리기: 일반 구간은 한 줄, 분기는 두 줄
  const mainPieces: RailPiece[] = [];
  for (const seg of layout.segments) {
    if (seg.kind === "switch") {
      mainPieces.push({ piece: { kind: "flat", length: seg.forkAt - seg.start }, start: seg.start, end: seg.forkAt, key: `${seg.key}.lead` });
    } else {
      mainPieces.push({ piece: seg, start: seg.start, end: seg.end, key: seg.key });
    }
  }
  drawLane(mainPieces, 0, 1);
  for (const seg of layout.segments) {
    if (seg.kind !== "switch") continue;
    if (seg.end < x0 || seg.start > x1) continue;
    const chosen = state.choices[seg.index];
    ([0, 1] as const).forEach((b) => {
      const dir = b === 0 ? -1 : 1;
      const passed = cx >= seg.forkAt;
      const alpha = passed && chosen !== undefined && chosen !== b ? 0.28 : 1;
      const lanePieces: RailPiece[] = seg.branches[b].map((pc) => ({ piece: pc, start: pc.start, end: pc.end, key: pc.key }));
      // 분기 길은 포크 지점에서 위/아래로 벌어졌다 합쳐진다. 그리는 동안 y를 구간별로 보간한다.
      ctx.save();
      const shiftAt = (x: number) => dir * laneSpread * smooth((x - seg.forkAt) / 3) * smooth((seg.end - x) / 3);
      ctx.globalAlpha = alpha;
      for (const side of ["left", "right"] as const) {
        const dy = side === "left" ? 0 : sepRail;
        for (const pc of lanePieces) {
          if (pc.end < x0 || pc.start > x1) continue;
          const gap = pc.piece[side] === "gap";
          const y = (x: number) => baseY + dy + hOff(x) + shiftAt(x);
          if (gap) {
            ctx.strokeStyle = "#7b5a5a";
            ctx.lineWidth = 3;
            ctx.setLineDash([3, 5]);
            ctx.beginPath();
            ctx.moveTo(xs(pc.start), y(pc.start));
            ctx.lineTo(xs(pc.start) + 10, y(pc.start) + 4);
            ctx.moveTo(xs(pc.end), y(pc.end));
            ctx.lineTo(xs(pc.end) - 10, y(pc.end) + 4);
            ctx.stroke();
            ctx.setLineDash([]);
            continue;
          }
          ctx.strokeStyle = (pc.piece.gems ?? 0) > 0 ? "#ffd86b" : "#c8c3d8";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          const from = Math.max(pc.start, x0);
          const to = Math.min(pc.end, x1);
          for (let x = from; x <= to + 0.001; x += 0.4) {
            if (x === from) ctx.moveTo(xs(x), y(x));
            else ctx.lineTo(xs(x), y(x));
          }
          ctx.stroke();
        }
      }
      // 보석
      for (const pc of lanePieces) {
        if ((pc.piece.gems ?? 0) <= 0 || pc.end < x0 || pc.start > x1) continue;
        for (let k = 0; k < (pc.piece.gems ?? 0); k++) {
          const gx = pc.start + ((k + 0.5) / (pc.piece.gems ?? 1)) * pc.piece.length;
          drawGem(ctx, xs(gx), baseY + hOff(gx) + shiftAt(gx) - sepRail * 1.8, 7, a.time + k, calm);
        }
      }
      // 길 이름표
      if (cx < seg.forkAt + 1 && seg.forkAt - cx < AHEAD_UNITS) {
        ctx.fillStyle = "#f4e9ff";
        ctx.font = `600 ${Math.max(11, h * 0.03)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(`${b === 0 ? "◀ 위" : "▶ 아래"} · ${seg.names[b]}`, xs(seg.forkAt + 5), baseY + dir * laneSpread - sepRail * 1.6);
      }
      ctx.restore();
    });
  }

  // 구멍 어둠 칠
  for (const seg of layout.segments) {
    const list: { pc: RailPiece; shiftFn?: (x: number) => number }[] = [];
    if (seg.kind === "switch") {
      ([0, 1] as const).forEach((b) => {
        const dir = b === 0 ? -1 : 1;
        seg.branches[b].forEach((pc) =>
          list.push({
            pc: { piece: pc, start: pc.start, end: pc.end, key: pc.key },
            shiftFn: (x: number) => dir * laneSpread * smooth((x - seg.forkAt) / 3) * smooth((seg.end - x) / 3),
          }),
        );
      });
    } else list.push({ pc: { piece: seg, start: seg.start, end: seg.end, key: seg.key } });
    for (const { pc, shiftFn } of list) {
      if (pc.piece.left === "gap" && pc.piece.right === "gap" && pc.end > x0 && pc.start < x1) {
        const mid = (pc.start + pc.end) / 2;
        const gy = baseY + sepRail * 0.5 + hOff(mid) + (shiftFn ? shiftFn(mid) : 0);
        const grad = ctx.createLinearGradient(0, gy, 0, gy + h * 0.28);
        grad.addColorStop(0, "#000");
        grad.addColorStop(1, "#1a0f2e");
        ctx.fillStyle = grad;
        ctx.fillRect(xs(pc.start), gy, (pc.end - pc.start) * pxu, h * 0.28);
      }
    }
  }

  // ---------- 경고 표지
  if (a.hazard) drawHazardMarker(ctx, a.hazard, xs, baseY, hOff, sepRail, h, a.time, calm, laneSpread);

  // 체크포인트 등불과 종점 불빛
  layout.checkpoints.slice(1).forEach((cp) => {
    if (cp > x0 && cp < x1) drawLamp(ctx, xs(cp), baseY + hOff(cp) - h * 0.17, state.checkpoint > 0 && cx >= cp, a.time, calm);
  });
  if (layout.length > x0 && layout.length - 8 < x1) {
    const gx = xs(layout.length - 3);
    const glow = ctx.createRadialGradient(gx, baseY - h * 0.1, 4, gx, baseY - h * 0.1, h * 0.45);
    glow.addColorStop(0, "rgba(255,244,200,0.95)");
    glow.addColorStop(1, "rgba(255,244,200,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(gx - h * 0.5, baseY - h * 0.6, h, h);
  }

  // ---------- 카트
  const t = terrainAt(layout, cx, state.choices);
  let cartDy = 0;
  if (forkSeg && forkSeg.kind === "switch") {
    const choice = state.choices[forkSeg.index] ?? (state.tilt > 0.15 ? 1 : 0);
    const prev = cx < forkSeg.forkAt ? 0 : laneOffset(layout, cx, choice, forkSeg.index);
    cartDy = prev * laneSpread;
  }
  const jumpH = state.air > 0 ? Math.sin(((0.55 - state.air) / 0.55) * Math.PI) * h * 0.2 : 0;
  const groundY = baseY + cartDy;
  const cartY = groundY - jumpH;
  drawCart(ctx, cartX, cartY, groundY + sepRail * 0.5, state, fx, h, sepRail, a.time, calm, !!(t.left === "gap" || t.right === "gap"));

  // 바람 줄(속도감)
  if (!calm) {
    const speed01 = Math.max(0, (state.v - 5) / 4);
    ctx.strokeStyle = `rgba(255,255,255,${0.1 + speed01 * 0.25})`;
    ctx.lineWidth = 1.5;
    const lines = 6 + Math.round(speed01 * 10);
    for (let i = 0; i < lines; i++) {
      const yy = h * (0.12 + 0.65 * hash(i * 3.7));
      const len = 30 + 90 * hash(i * 1.9) * (0.5 + speed01);
      const xx = ((((hash(i * 7.3) * w * 1.4 - a.time * (300 + state.v * 90) * (0.5 + hash(i))) % (w * 1.4)) + w * 1.4) % (w * 1.4)) - w * 0.2;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx + len, yy);
      ctx.stroke();
    }
  }

  // 불꽃 입자
  for (const s of fx.sparks) {
    const k = s.life / s.max;
    ctx.fillStyle = `rgba(255,${Math.round(150 + 90 * k)},60,${k})`;
    ctx.fillRect(s.x, s.y, 3, 3);
  }
  if (calm && fx.staticSpark > 0) {
    ctx.fillStyle = "#ffd86b";
    ctx.font = `${h * 0.05}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("✦", cartX + 12, groundY + sepRail * 1.2);
  }

  ctx.restore();

  // 붉은 어두워짐(충돌)
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(120,0,0,${fx.flash * (calm ? 0.25 : 0.45)})`;
    ctx.fillRect(0, 0, w, h);
  }
  // 터널 가장자리 어둠
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.75);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function drawCrystalLayer(ctx: CanvasRenderingContext2D, w: number, h: number, off: number, depth: number, color: string, count: number, seed: number) {
  ctx.fillStyle = color;
  const spacing = w / count;
  const total = spacing * (count + 2);
  for (let i = -1; i < count + 1; i++) {
    const idx = Math.floor((off * 40 + i * spacing) / spacing);
    const pos = ((((i * spacing - off * 40) % total) + total) % total) - spacing;
    const r = hash(idx + seed * 31);
    const topH = h * depth * (0.25 + r * 0.5);
    ctx.beginPath();
    ctx.moveTo(pos - spacing * 0.3, -2);
    ctx.lineTo(pos + spacing * 0.3, -2);
    ctx.lineTo(pos + (r - 0.5) * 12, topH);
    ctx.closePath();
    ctx.fill();
    if (r > 0.55) {
      const botH = h * depth * 0.4 * (0.4 + r * 0.5);
      ctx.beginPath();
      ctx.moveTo(pos - spacing * 0.2, h + 2);
      ctx.lineTo(pos + spacing * 0.2, h + 2);
      ctx.lineTo(pos, h - botH);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawLanterns(ctx: CanvasRenderingContext2D, w: number, h: number, off: number, time: number, calm: boolean) {
  const spacing = w / 3.2;
  const total = spacing * 6;
  for (let i = 0; i < 6; i++) {
    const pos = ((((i * spacing - off * 40) % total) + total) % total) - spacing;
    const flick = calm ? 1 : 0.85 + Math.sin(time * 9 + i * 2) * 0.15;
    const y = h * (0.2 + 0.12 * hash(i + 4));
    const g = ctx.createRadialGradient(pos, y, 1, pos, y, h * 0.16);
    g.addColorStop(0, `rgba(255,214,120,${0.75 * flick})`);
    g.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(pos - h * 0.2, y - h * 0.2, h * 0.4, h * 0.4);
    ctx.fillStyle = "#ffd36b";
    ctx.beginPath();
    ctx.arc(pos, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number, calm: boolean) {
  const bob = calm ? 0 : Math.sin(time * 4) * 2;
  ctx.fillStyle = "#7fe8ff";
  ctx.beginPath();
  ctx.moveTo(x, y - r + bob);
  ctx.lineTo(x + r * 0.8, y + bob);
  ctx.lineTo(x, y + r + bob);
  ctx.lineTo(x - r * 0.8, y + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e9fbff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawLamp(ctx: CanvasRenderingContext2D, x: number, y: number, lit: boolean, time: number, calm: boolean) {
  ctx.strokeStyle = "#6b5a46";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 40);
  ctx.lineTo(x, y + 30);
  ctx.stroke();
  const glow = lit ? 1 : 0.25;
  const g = ctx.createRadialGradient(x, y, 2, x, y, 60);
  g.addColorStop(0, `rgba(255,230,140,${0.9 * glow})`);
  g.addColorStop(1, "rgba(255,230,140,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - 60, y - 60, 120, 120);
  ctx.fillStyle = lit ? "#fff1a8" : "#5d5470";
  ctx.beginPath();
  ctx.arc(x, y, calm ? 7 : 7 + Math.sin(time * 8) * (lit ? 1 : 0), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8def5";
  ctx.font = "600 12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("체크포인트", x, y - 48);
}

function drawHazardMarker(
  ctx: CanvasRenderingContext2D,
  hz: Hazard,
  xs: (x: number) => number,
  baseY: number,
  hOff: (x: number) => number,
  sep: number,
  h: number,
  time: number,
  calm: boolean,
  laneSpread: number,
) {
  const x = xs(hz.start);
  const y = baseY + hOff(hz.start) - sep * 2.4 - (calm ? 0 : Math.abs(Math.sin(time * 6)) * 5);
  ctx.save();
  ctx.fillStyle = "#ffcf2e";
  ctx.strokeStyle = "#3b2a00";
  ctx.lineWidth = 2;
  const s = Math.max(14, h * 0.045);
  if (hz.kind === "fork") {
    // 위·아래 두 갈래 화살표
    ctx.font = `700 ${s}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffcf2e";
    ctx.fillText("◀ 위  ·  아래 ▶", x, baseY - laneSpread * 0.2 - sep * 3);
  } else if (hz.kind === "hill") {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const xx = x + i * s * 1.1;
      ctx.moveTo(xx, y + s * 0.4);
      ctx.lineTo(xx + s * 0.5, y - s * 0.5);
      ctx.lineTo(xx + s, y + s * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s, y + s * 0.6);
    ctx.lineTo(x - s, y + s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3b2a00";
    ctx.font = `800 ${s}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(hz.kind === "tilt" ? (hz.side === "right" ? "▶" : "◀") : "!", x, y + s * 0.45);
  }
  ctx.restore();
}

function drawCart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shadowY: number,
  s: CartState,
  fx: Fx,
  h: number,
  sep: number,
  time: number,
  calm: boolean,
  overGap: boolean,
) {
  const sc = Math.max(0.8, h / 420);
  // 그림자: 체공 중에는 작아진다
  const air = s.air > 0 ? Math.sin(((0.55 - s.air) / 0.55) * Math.PI) : 0;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, shadowY + 6, 38 * sc * (1 - air * 0.5), 6 * sc * (1 - air * 0.5), 0, 0, Math.PI * 2);
  ctx.fill();

  const squash = 1 - fx.landSquash * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + fx.landSquash * 0.08, squash);
  const blink = s.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.45;
  // 기울기: 가까운 바퀴(오른쪽)와 먼 바퀴(왼쪽)가 오르내린다
  const lean = s.tilt;
  const nearY = sep + lean * 5 * sc; // 오른쪽 바퀴(아래 레일)
  const farY = -lean * 5 * sc; // 왼쪽 바퀴(위 레일)
  const slip = s.wheelGrace > 0 && overGap ? Math.sin(time * 50) * 2 : 0;
  ctx.rotate(lean * 0.22);
  // 몸통
  ctx.fillStyle = "#8c5b2e";
  ctx.strokeStyle = "#2b1a0a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-34 * sc, -28 * sc + farY * 0.2);
  ctx.lineTo(34 * sc, -28 * sc + farY * 0.2);
  ctx.lineTo(28 * sc, 4 * sc);
  ctx.lineTo(-28 * sc, 4 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c18a50";
  ctx.fillRect(-34 * sc, -32 * sc + farY * 0.2, 68 * sc, 6 * sc);
  // 광석(보석 한 줌)
  ctx.fillStyle = "#7fe8ff";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc((-18 + i * 12) * sc, -32 * sc + farY * 0.2 - (i % 2) * 4 * sc, 5 * sc, 0, Math.PI * 2);
    ctx.fill();
  }
  // 바퀴
  const wheel = (wx: number, wy: number, r: number) => {
    ctx.fillStyle = "#2a2a36";
    ctx.beginPath();
    ctx.arc(wx, wy + slip, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#9a97ad";
    ctx.lineWidth = 2;
    const ang = calm ? 0 : s.x * 3;
    ctx.beginPath();
    ctx.moveTo(wx - Math.cos(ang) * r * 0.8, wy + slip - Math.sin(ang) * r * 0.8);
    ctx.lineTo(wx + Math.cos(ang) * r * 0.8, wy + slip + Math.sin(ang) * r * 0.8);
    ctx.stroke();
  };
  wheel(-20 * sc, farY + 2 * sc, 7 * sc); // 먼 쪽(왼쪽)
  wheel(20 * sc, farY + 2 * sc, 7 * sc);
  ctx.fillStyle = "#ffd86b";
  wheel(-20 * sc, nearY - 3 * sc, 9 * sc);
  wheel(20 * sc, nearY - 3 * sc, 9 * sc);
  ctx.restore();
  // 라벨: 어느 쪽이 왼쪽 바퀴인가
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `700 ${Math.max(10, h * 0.026)}px sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("왼", x - 48 * sc, y + 2);
  ctx.fillText("오", x - 48 * sc, y + sep + 6);
}
export { nextHazard };
