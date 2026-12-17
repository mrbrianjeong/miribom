import type { SVGProps } from "react";

/** 직접 그린 작은 SVG 그림들. 외부 저작물은 쓰지 않는다. 좌표는 (0,0)을 중심으로 한다. */

export function Sheep({ x = 0, y = 0, scale = 1, ...rest }: { x?: number; y?: number; scale?: number } & SVGProps<SVGGElement>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} {...rest}>
      <ellipse cx="0" cy="0" rx="17" ry="12" className="fill-card stroke-foreground" strokeWidth="1.5" />
      <circle cx="-10" cy="-6" r="6" className="fill-card stroke-foreground" strokeWidth="1.5" />
      <circle cx="-9" cy="-3" r="3.4" className="fill-foreground/80" />
      <circle cx="6" cy="-8" r="6" className="fill-card stroke-foreground" strokeWidth="1.5" />
      <circle cx="-7.7" cy="-3.6" r="0.8" className="fill-card" />
      <line x1="-8" y1="11" x2="-8" y2="18" className="stroke-foreground" strokeWidth="2" strokeLinecap="round" />
      <line x1="8" y1="11" x2="8" y2="18" className="stroke-foreground" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

export function Heart({ x = 0, y = 0, full = true, size = 1 }: { x?: number; y?: number; full?: boolean; size?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0 6 C-10 -2 -6 -10 0 -5 C6 -10 10 -2 0 6Z"
      className={full ? "fill-primary stroke-primary" : "fill-none stroke-muted-foreground"}
      strokeWidth="1.4"
    />
  );
}

export function KeyIcon({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeLinecap="round">
      <circle cx="-7" cy="0" r="5" fill="none" stroke="oklch(0.75 0.15 85)" strokeWidth="3" />
      <line x1="-2" y1="0" x2="11" y2="0" stroke="oklch(0.75 0.15 85)" strokeWidth="3" />
      <line x1="8" y1="0" x2="8" y2="5" stroke="oklch(0.75 0.15 85)" strokeWidth="3" />
      <line x1="12" y1="0" x2="12" y2="4" stroke="oklch(0.75 0.15 85)" strokeWidth="3" />
    </g>
  );
}

export function StarShape({ r = 8, ...rest }: { r?: number } & SVGProps<SVGPolygonElement>) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    return `${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`;
  }).join(" ");
  return <polygon points={pts} {...rest} />;
}

export function Bird({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="0" rx="9" ry="6" className="fill-foreground/80" />
      <path d="M-4 -2 Q-12 -14 -18 -6 Q-10 -6 -4 2Z" className="fill-foreground/60" />
      <path d="M4 -2 Q12 -14 18 -6 Q10 -6 4 2Z" className="fill-foreground/60" />
      <polygon points="9,-1 15,1 9,3" fill="oklch(0.78 0.15 70)" />
      <circle cx="5" cy="-2" r="1.2" className="fill-card" />
    </g>
  );
}

/** 이 파일의 오행 색. 색만으로 구분하지 않도록 모양과 글자도 함께 그린다. */
export const ELEMENT_COLOR = [
  "oklch(0.7 0.15 145)", // 목
  "oklch(0.66 0.2 28)", // 화
  "oklch(0.82 0.14 92)", // 토
  "oklch(0.93 0.01 250)", // 금
  "oklch(0.65 0.15 245)", // 수
] as const;

export function ElementShape({ element, size = 10 }: { element: number; size?: number }) {
  const s = size;
  const common = { className: "stroke-foreground/70", strokeWidth: 1.2, fill: "currentColor" } as const;
  switch (element) {
    case 0:
      return <path d={`M0 ${-s} Q${s} ${-s * 0.2} 0 ${s} Q${-s} ${-s * 0.2} 0 ${-s}Z`} {...common} />;
    case 1:
      return <polygon points={`0,${-s} ${s},${s * 0.8} ${-s},${s * 0.8}`} {...common} />;
    case 2:
      return <rect x={-s * 0.85} y={-s * 0.85} width={s * 1.7} height={s * 1.7} {...common} />;
    case 3:
      return <circle r={s * 0.95} {...common} />;
    default:
      return <path d={`M0 ${-s} Q${s} ${s * 0.3} 0 ${s} Q${-s} ${s * 0.3} 0 ${-s}Z`} {...common} />;
  }
}

/**
 * 막대 인물. phase(라디안)에 맞춰 팔과 다리가 엇갈려 흔들리고 몸이 위아래로 통통 튄다.
 * amp는 흔드는 크기(0이면 선 자세), armsUp은 "얼음!" 자세처럼 한쪽 팔을 든 모양.
 */
export function Walker({ x = 0, y = 0, phase = 0, amp = 1, armsUp = false, scale = 1 }: { x?: number; y?: number; phase?: number; amp?: number; armsUp?: boolean; scale?: number }) {
  const s = Math.sin(phase) * amp;
  const bob = Math.abs(Math.cos(phase)) * 3 * amp;
  const deg = (v: number, base = 0) => `rotate(${base + v * 55})`;
  return (
    <g transform={`translate(${x} ${y - bob}) scale(${scale})`} strokeLinecap="round" className="stroke-foreground">
      <g transform="translate(0 10)">
        <line x1="0" y1="0" x2="0" y2="18" strokeWidth="4" transform={deg(s, 5)} />
        <line x1="0" y1="0" x2="0" y2="18" strokeWidth="4" transform={deg(-s, -5)} />
      </g>
      <line x1="0" y1="-20" x2="0" y2="10" strokeWidth="4" />
      <g transform="translate(0 -14)">
        <line x1="0" y1="0" x2="0" y2="14" strokeWidth="3" transform={armsUp ? "rotate(150)" : deg(-s, -14)} />
        <line x1="0" y1="0" x2="0" y2="14" strokeWidth="3" transform={armsUp ? "rotate(-150)" : deg(s, 14)} />
      </g>
      <circle cx="0" cy="-30" r="10" strokeWidth="2" className="fill-card stroke-foreground" />
    </g>
  );
}
