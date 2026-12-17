// 강물 배 타기 캔버스 그림(위에서 내려다본 시점). 상태만 읽는다.
import {
  RIVER,
  centerAt,
  halfWidthAt,
  hippoPhase,
  islandAt,
  obstaclePos,
  activeObstacles,
  BT,
  type BoatConfig,
  type BoatState,
  type Obstacle,
} from "@/lib/quest/boat";

export type Foam = { x: number; y: number; r: number; life: number; max: number };
export type BoatFx = {
  foam: Foam[];
  oarL: number;
  oarR: number;
  flash: number;
  shake: number;
  petalPop: number;
};
export const newBoatFx = (): BoatFx => ({ foam: [], oarL: 0, oarR: 0, flash: 0, shake: 0, petalPop: 0 });

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export type BoatDraw = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  cfg: BoatConfig;
  state: BoatState;
  fx: BoatFx;
  time: number;
  reducedMotion: boolean;
};

export function boatView(w: number, h: number) {
  const pxu = Math.min(w / 4.2, h / 7.5);
  return { pxu, boatSY: h * 0.74 };
}

export function drawBoatScene(a: BoatDraw) {
  const { ctx, w, h, state: s, fx, cfg, reducedMotion: calm } = a;
  const { pxu, boatSY } = boatView(w, h);
  const camX = centerAt(s.y) * 0.5 + s.x * 0.5;
  const sx = (x: number) => w / 2 + (x - camX) * pxu;
  const sy = (y: number) => boatSY - (y - s.y) * pxu;
  const yTop = s.y + boatSY / pxu + 1;
  const yBot = s.y - (h - boatSY) / pxu - 1;

  ctx.save();
  if (!calm && fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake * 7, (Math.random() - 0.5) * fx.shake * 7);

  // 물
  const water = ctx.createLinearGradient(0, 0, 0, h);
  water.addColorStop(0, "#1c6f8e");
  water.addColorStop(1, "#2a93a8");
  ctx.fillStyle = water;
  ctx.fillRect(-10, -10, w + 20, h + 20);

  // 물결 줄무늬(흐르는 방향)
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  const flowOff = calm ? 0 : (a.time * 0.9) % 1;
  for (let k = Math.floor(yBot * 1.5); k < yTop * 1.5; k++) {
    const y = k / 1.5;
    const yy = sy(y) - flowOff * pxu * 0.3;
    for (let m = 0; m < 5; m++) {
      const x = camX + (hash(k * 13 + m) - 0.5) * 6;
      ctx.beginPath();
      ctx.moveTo(sx(x), yy);
      ctx.quadraticCurveTo(sx(x) + 10, yy - 3, sx(x) + 24, yy);
      ctx.stroke();
    }
  }

  // 강둑과 섬(물가 가장자리 그림)
  const step = 0.4;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let y = Math.floor(yBot / step) * step; y <= yTop; y += step) {
    const c = centerAt(y);
    const hw = halfWidthAt(y);
    left.push([sx(c - hw), sy(y)]);
    right.push([sx(c + hw), sy(y)]);
  }
  const bank = (pts: [number, number][], side: -1 | 1) => {
    ctx.fillStyle = "#3d7a3a";
    ctx.beginPath();
    ctx.moveTo(side < 0 ? -20 : w + 20, pts[0][1]);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(side < 0 ? -20 : w + 20, pts[pts.length - 1][1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e8d9a0";
    ctx.lineWidth = 4;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  bank(left, -1);
  bank(right, 1);
  // 갈대
  ctx.strokeStyle = "#2a5d28";
  ctx.lineWidth = 2;
  for (let k = Math.floor(yBot * 2); k < yTop * 2; k++) {
    const y = k / 2;
    const side = hash(k) > 0.5 ? 1 : -1;
    const x = centerAt(y) + side * (halfWidthAt(y) + 0.15 + hash(k + 9) * 0.5);
    ctx.beginPath();
    ctx.moveTo(sx(x), sy(y));
    ctx.lineTo(sx(x) + side * 3, sy(y) - 14 - (calm ? 0 : Math.sin(a.time * 2 + k) * 2));
    ctx.stroke();
  }
  // 섬
  if (yTop > RIVER.forkFrom && yBot < RIVER.forkTo) {
    ctx.fillStyle = "#3d7a3a";
    ctx.strokeStyle = "#e8d9a0";
    ctx.lineWidth = 4;
    ctx.beginPath();
    let first = true;
    const ys: number[] = [];
    for (let y = Math.max(RIVER.forkFrom, yBot); y <= Math.min(RIVER.forkTo, yTop); y += 0.4) ys.push(y);
    for (const y of ys) {
      const x = sx(centerAt(y) - islandAt(y));
      if (first) ctx.moveTo(x, sy(y));
      else ctx.lineTo(x, sy(y));
      first = false;
    }
    for (const y of ys.slice().reverse()) ctx.lineTo(sx(centerAt(y) + islandAt(y)), sy(y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 물살 방향 화살표
  const sec = RIVER.sections.find((q) => s.y >= q.from && s.y < q.to);
  if (sec && Math.abs(sec.current) > 0.05) {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = `${pxu * 0.35}px sans-serif`;
    ctx.textAlign = "center";
    for (let k = 0; k < 3; k++) {
      const y = s.y + 1.2 + k * 1.6;
      ctx.fillText(sec.current > 0 ? "→" : "←", sx(centerAt(y) + (k - 1) * 0.6), sy(y));
    }
  }

  // 폭포 가장자리와 물길 표시
  if (yTop > RIVER.fallFrom) {
    for (let k = 0; k < 8; k++) {
      const y = RIVER.fallFrom + k * 5;
      if (y > yBot && y < yTop) {
        ctx.fillStyle = `rgba(255,255,255,${0.04 + k * 0.012})`;
        ctx.fillRect(sx(centerAt(y) - 1.3), sy(y) - 6, pxu * 2.6, 12);
      }
    }
    // 가운데 물길 부표
    const gy = RIVER.gateY;
    if (gy > yBot && gy < yTop + 6) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = "#ffcf2e";
        ctx.strokeStyle = "#7a4d00";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx(centerAt(gy) + side * BT.chuteHalf), sy(gy), pxu * 0.09, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(sx(centerAt(gy) - 1.2), sy(gy) - 2, pxu * 2.4, 4);
      // 물안개
      const mist = ctx.createLinearGradient(0, sy(gy) - 40, 0, sy(gy) + 40);
      mist.addColorStop(0, "rgba(255,255,255,0)");
      mist.addColorStop(1, "rgba(255,255,255,0.55)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, sy(gy) - 40, w, 80);
    }
  }
  // 부두
  if (RIVER.dockY > yBot && RIVER.dockY < yTop + 2) {
    const dy = sy(RIVER.dockY);
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(sx(centerAt(RIVER.dockY) - 1.6), dy - pxu * 0.3, pxu * 3.2, pxu * 0.6);
    ctx.strokeStyle = "#4a2f12";
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(sx(centerAt(RIVER.dockY) - 1.6) + (i * pxu * 3.2) / 8, dy - pxu * 0.3);
      ctx.lineTo(sx(centerAt(RIVER.dockY) - 1.6) + (i * pxu * 3.2) / 8, dy + pxu * 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = "#fff1a8";
    ctx.beginPath();
    ctx.arc(sx(centerAt(RIVER.dockY) + 1.4), dy - pxu * 0.4, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // 소용돌이
  RIVER.whirls.forEach((wh, i) => {
    if (wh.y < yBot - 2 || wh.y > yTop + 2) return;
    const x = sx(wh.x);
    const y = sy(wh.y);
    const gone = s.escaped.includes(i);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = gone ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.8)";
    ctx.lineWidth = 3;
    const rot = calm ? 0 : a.time * 2.2 * wh.dir;
    for (let arm = 0; arm < 3; arm++) {
      ctx.beginPath();
      for (let t = 0; t < 2.8; t += 0.1) {
        const r = (0.08 + t * 0.2) * pxu;
        const ang = rot + t * 1.6 * wh.dir + (arm * Math.PI * 2) / 3;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  });

  // 꽃잎
  RIVER.petals.forEach((p, i) => {
    if (s.petalKeys.includes(i) || p.y < yBot - 1 || p.y > yTop + 1) return;
    ctx.fillStyle = "#ffb3c7";
    ctx.beginPath();
    ctx.ellipse(sx(p.x), sy(p.y), pxu * 0.1, pxu * 0.06, calm ? 0 : a.time + i, 0, Math.PI * 2);
    ctx.fill();
  });

  // 장애물
  for (const o of activeObstacles(cfg.failures)) {
    const pos = obstaclePos(o, s.t);
    if (pos.y < yBot - 1 || pos.y > yTop + 1) continue;
    drawObstacle(ctx, o, sx(pos.x), sy(pos.y), pxu, s.t, a.time, calm, pos.x - o.x);
  }

  // 거품
  for (const f of fx.foam) {
    ctx.strokeStyle = `rgba(255,255,255,${(f.life / f.max) * 0.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx(f.x), sy(f.y), f.r * pxu * (1.4 - f.life / f.max), 0, Math.PI * 2);
    ctx.stroke();
  }

  drawBoat(ctx, sx(s.x), boatSY, pxu, s, fx, a.time, calm);

  ctx.restore();

  // 경고 핀: 화면 밖(위쪽) 가까운 위험을 가장자리에 표시한다
  ctx.font = "700 13px sans-serif";
  ctx.textAlign = "center";
  const reach = Math.max(5, s.v * cfg.warnLead * 1.4);
  for (const o of activeObstacles(cfg.failures)) {
    const pos = obstaclePos(o, s.t);
    const dy = pos.y - s.y;
    if (dy < (boatSY / pxu) || dy > reach + boatSY / pxu) continue;
    ctx.fillStyle = "#ffcf2e";
    ctx.strokeStyle = "#3b2a00";
    ctx.lineWidth = 2;
    const px = Math.max(16, Math.min(w - 16, sx(pos.x)));
    ctx.beginPath();
    ctx.moveTo(px, 4);
    ctx.lineTo(px + 11, 22);
    ctx.lineTo(px - 11, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3b2a00";
    ctx.fillText(PIN[o.kind], px, 19);
  }

  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(160,20,20,${fx.flash * (calm ? 0.2 : 0.4)})`;
    ctx.fillRect(0, 0, w, h);
  }
  // 폭포 접근: 화면이 하얗게 번진다
  if (s.y > RIVER.fallFrom) {
    const k = Math.min(1, (s.y - RIVER.fallFrom) / (RIVER.dockY - RIVER.fallFrom));
    ctx.fillStyle = `rgba(255,255,255,${k * (calm ? 0.12 : 0.25)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

const PIN: Record<Obstacle["kind"], string> = { rock: "!", reef: "~", croc: "악", hippo: "하" };

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, x: number, y: number, pxu: number, t: number, time: number, calm: boolean, dx: number) {
  const r = o.r * pxu;
  if (o.kind === "rock") {
    ctx.fillStyle = "#6f7480";
    ctx.strokeStyle = "#3a3e48";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rr = r * (0.85 + 0.25 * Math.sin(i * 3.1 + o.y));
      ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.kind === "reef") {
    // 물속 암초: 어두운 그림자와 하얀 물거품 고리
    ctx.fillStyle = "rgba(20,50,70,0.55)";
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.1, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    const pulse = calm ? 1 : 1 + Math.sin(time * 4) * 0.08;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.35 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (o.kind === "croc") {
    const dir = Math.cos(t * (o.speed ?? 1) + (o.phase ?? 0)) >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = "#4f8a3a";
    ctx.strokeStyle = "#24461a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 주둥이와 꼬리
    ctx.beginPath();
    ctx.moveTo(r * 1.5, -r * 0.3);
    ctx.lineTo(r * 2.7, -r * 0.15);
    ctx.lineTo(r * 2.7, r * 0.15);
    ctx.lineTo(r * 1.5, r * 0.3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 1.5, 0);
    ctx.quadraticCurveTo(-r * 2.4, calm ? 0 : Math.sin(time * 6) * r * 0.5, -r * 3, 0);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#ffe84d";
    ctx.beginPath();
    ctx.arc(r * 1.2, -r * 0.45, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 1.2, r * 0.45, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    void dx;
  } else if (o.kind === "hippo") {
    const ph = hippoPhase(o, t);
    if (ph === "down") {
      ctx.fillStyle = "rgba(20,50,70,0.35)";
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.2, r, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (ph === "warn") {
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const bx = x + Math.sin(time * 3 + i * 1.7) * r * 0.8;
        const by = y + Math.cos(time * 2.4 + i * 2.1) * r * 0.8;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, r * 1.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = "#9a8a9c";
      ctx.strokeStyle = "#4b3f4e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.15, r * 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c9b5cb";
      ctx.beginPath();
      ctx.ellipse(x, y + r * 0.45, r * 0.7, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#222";
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.25, 3, 0, Math.PI * 2);
      ctx.arc(x + r * 0.3, y - r * 0.25, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBoat(ctx: CanvasRenderingContext2D, x: number, y: number, pxu: number, s: BoatState, fx: BoatFx, time: number, calm: boolean) {
  const L = pxu * 0.34;
  const blink = s.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI + s.heading); // 뱃머리가 화면 위쪽을 향한다
  if (blink) ctx.globalAlpha = 0.45;
  // 그림자 물결
  ctx.fillStyle = "rgba(0,40,60,0.25)";
  ctx.beginPath();
  ctx.ellipse(3, 5, L * 0.55, L * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  // 노
  const oar = (side: -1 | 1, t: number) => {
    ctx.strokeStyle = "#caa066";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side * L * 0.4, 0);
    ctx.lineTo(side * (L * 1.2), -L * 0.6 * (1 - t * 1.6) + L * 0.3 * t);
    ctx.stroke();
  };
  oar(1, fx.oarL); // 180도 돌려 그리므로 화면 왼쪽이 +쪽이다
  oar(-1, fx.oarR);
  // 종이배 선체
  ctx.fillStyle = "#fff6e6";
  ctx.strokeStyle = "#8a6b3f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, L * 1.1); // 뱃머리(앞)
  ctx.quadraticCurveTo(L * 0.7, L * 0.2, L * 0.5, -L * 0.8);
  ctx.lineTo(-L * 0.5, -L * 0.8);
  ctx.quadraticCurveTo(-L * 0.7, L * 0.2, 0, L * 1.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e9d2a6";
  ctx.beginPath();
  ctx.moveTo(0, L * 0.9);
  ctx.lineTo(L * 0.3, -L * 0.6);
  ctx.lineTo(-L * 0.3, -L * 0.6);
  ctx.closePath();
  ctx.fill();
  // 뱃머리 방향 표식
  ctx.fillStyle = "#e0527a";
  ctx.beginPath();
  ctx.moveTo(0, L * 1.1);
  ctx.lineTo(L * 0.18, L * 0.7);
  ctx.lineTo(-L * 0.18, L * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  void calm;
}
