import { useId, type ReactNode } from "react";

import { ELEMENT_TINT, tarotCard } from "@/lib/quest/tarot";
import type { TarotId } from "@/lib/quest/types";
import { cn } from "@/lib/utils";

// 직접 그린 SVG 삽화 22장. 같은 틀(라벤더 하늘, 금색 테두리, 이름표)에 카드마다 다른 장면을 넣는다.
// viewBox는 100x150이고, 장면은 y 18~118 안에 그린다. 외부 그림은 쓰지 않는다.

const GOLD = "#e8c25f";
const GOLD_DEEP = "#b98a2c";
const CREAM = "#fff6dc";
const PLUM = "#4a3380";
const LAV = "#b9a2ec";
const LAV_SOFT = "#e5dafb";
const SKIN = "#ffe3cf";
const ROSE = "#f4a6bd";

function Spark({ x, y, r = 3, fill = GOLD }: { x: number; y: number; r?: number; fill?: string }) {
  const k = r * 0.28;
  return <path d={`M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`} fill={fill} />;
}

/** 머리·몸통을 가진 작은 인물. 카드마다 옷 색만 바꿔 쓴다. */
function Person({ x, y, s = 1, robe = PLUM, hair = "#6b4a2c", children }: { x: number; y: number; s?: number; robe?: string; hair?: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-9 26 L-5 -2 Q0 -6 5 -2 L9 26Z" fill={robe} />
      <circle cx="0" cy="-8" r="5.5" fill={SKIN} />
      <path d="M-6 -9 Q0 -18 6 -9 Q3 -12 0 -12 Q-3 -12 -6 -9Z" fill={hair} />
      {children}
    </g>
  );
}

function Clouds({ y = 100 }: { y?: number }) {
  return (
    <g fill="#fff" opacity="0.85">
      <ellipse cx="22" cy={y} rx="14" ry="5" />
      <ellipse cx="34" cy={y - 3} rx="9" ry="5" />
      <ellipse cx="76" cy={y + 6} rx="16" ry="5" />
      <ellipse cx="66" cy={y + 3} rx="9" ry="4.5" />
    </g>
  );
}

const SCENES: Record<TarotId, () => ReactNode> = {
  fool: () => (
    <>
      <circle cx="68" cy="38" r="12" fill={GOLD} opacity="0.9" />
      <path d="M0 96 L46 96 Q60 92 66 100 L100 100 L100 120 L0 120Z" fill="#8ccaa6" />
      <path d="M46 96 Q56 98 54 118 L100 118 L100 100 L66 100 Q60 92 46 96Z" fill="#6fb08c" opacity="0.6" />
      <Person x={38} y={56} robe="#f4a6bd">
        <path d="M5 4 L24 -8" stroke="#8a6a3a" strokeWidth="1.6" />
        <rect x="21" y="-14" width="8" height="7" rx="2" fill="#e0b46a" />
        <circle cx="0" cy="-17" r="2" fill={ROSE} />
      </Person>
      <g transform="translate(22 88)">
        <ellipse cx="0" cy="0" rx="7" ry="5" fill="#fff" />
        <circle cx="-6" cy="-3" r="3.2" fill="#fff" />
        <circle cx="-7" cy="-3.5" r="0.7" fill={PLUM} />
      </g>
      <Spark x={80} y={70} r={3.5} />
      <Spark x={14} y={50} r={2.4} fill="#fff" />
    </>
  ),
  magician: () => (
    <>
      <path d="M50 34 c-6 -6 -14 -2 -10 3 c4 5 10 -1 10 -1 c0 0 6 6 10 1 c4 -5 -4 -9 -10 -3Z" fill="none" stroke={GOLD} strokeWidth="1.8" />
      <Person x={50} y={52} robe="#e07a7a">
        <path d="M5 2 L16 -22" stroke="#fff" strokeWidth="1.8" />
        <Spark x={16} y={-24} r={3} />
      </Person>
      <rect x="18" y="92" width="64" height="7" rx="2" fill="#7d5aba" />
      <rect x="24" y="99" width="5" height="20" fill="#6a4aa5" />
      <rect x="71" y="99" width="5" height="20" fill="#6a4aa5" />
      <path d="M26 92 q4 -9 8 0Z" fill={GOLD} />
      <circle cx="46" cy="88" r="3.8" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="0.8" />
      <path d="M56 92 L56 80" stroke="#8a6a3a" strokeWidth="1.8" />
      <path d="M68 91 L68 76 M65 80 L71 80" stroke="#cfd8f0" strokeWidth="1.8" />
    </>
  ),
  "high-priestess": () => (
    <>
      <rect x="12" y="28" width="12" height="90" rx="2" fill="#2f2560" />
      <rect x="76" y="28" width="12" height="90" rx="2" fill={LAV_SOFT} />
      <path d="M24 30 Q50 22 76 30 L76 118 L24 118Z" fill="#7c63c4" opacity="0.7" />
      <path d="M34 32 Q50 26 66 32 M32 60 Q50 54 68 60" stroke={GOLD} strokeWidth="0.8" fill="none" />
      <path d="M50 38 a8 8 0 1 1 -6 -7 a6 6 0 1 0 6 7Z" fill={CREAM} />
      <Person x={50} y={62} robe="#5a49a8">
        <rect x="-6" y="14" width="12" height="9" rx="1.5" fill={CREAM} />
      </Person>
      <path d="M26 118 Q50 108 74 118Z" fill="#4a7fc0" opacity="0.7" />
    </>
  ),
  empress: () => (
    <>
      <path d="M0 100 Q50 84 100 100 L100 120 L0 120Z" fill="#9bd7b0" />
      <g stroke="#e8c25f" strokeWidth="1.4">
        <path d="M14 112 L16 88 M22 112 L22 86 M82 112 L80 88 M90 112 L90 86" />
      </g>
      <g fill={GOLD}>
        <ellipse cx="16" cy="86" rx="2" ry="4" /><ellipse cx="22" cy="84" rx="2" ry="4" /><ellipse cx="80" cy="86" rx="2" ry="4" /><ellipse cx="90" cy="84" rx="2" ry="4" />
      </g>
      <path d="M32 90 Q50 60 68 90 L72 102 L28 102Z" fill="#f6b8c8" />
      <circle cx="50" cy="52" r="7" fill={SKIN} />
      <path d="M43 50 Q50 40 57 50 Q50 46 43 50Z" fill="#a0683c" />
      <g fill={GOLD}><Spark x={42} y={40} r={2.6} /><Spark x={50} y={36} r={3} /><Spark x={58} y={40} r={2.6} /></g>
      <path d="M50 70 c-4 -4 -9 0 -5 5 l5 5 l5 -5 c4 -5 -1 -9 -5 -5Z" fill="#fff" opacity="0.9" />
    </>
  ),
  emperor: () => (
    <>
      <path d="M0 104 L28 62 L46 86 L66 52 L100 104Z" fill="#c2b0ea" />
      <path d="M66 52 L74 66 L58 66Z" fill="#fff" opacity="0.8" />
      <rect x="28" y="62" width="44" height="52" rx="3" fill="#6a4aa5" />
      <circle cx="26" cy="68" r="5" fill={GOLD} /><circle cx="74" cy="68" r="5" fill={GOLD} />
      <path d="M21 66 q-4 -6 2 -9 M79 66 q4 -6 -2 -9" stroke={GOLD_DEEP} strokeWidth="1.4" fill="none" />
      <path d="M38 112 L40 68 Q50 60 60 68 L62 112Z" fill="#d86a6a" />
      <circle cx="50" cy="56" r="6" fill={SKIN} />
      <path d="M44 56 Q50 66 56 56 Q50 70 44 56Z" fill="#fff" />
      <path d="M43 50 h14 l-2 -6 l-3 3 l-2 -5 l-2 5 l-3 -3Z" fill={GOLD} />
      <path d="M62 80 L62 100" stroke={GOLD} strokeWidth="2" /><circle cx="62" cy="78" r="3" fill="none" stroke={GOLD} strokeWidth="1.6" />
    </>
  ),
  hierophant: () => (
    <>
      <rect x="14" y="30" width="10" height="88" rx="2" fill="#8b72d0" />
      <rect x="76" y="30" width="10" height="88" rx="2" fill="#8b72d0" />
      <path d="M24 34 h52 v8 h-52Z" fill="#6a4aa5" />
      <Person x={50} y={60} robe="#d86a8a"><path d="M-12 -6 h2 v28 h-2Z" fill={GOLD} /></Person>
      <path d="M50 28 l-8 0 M50 22 h-6 M50 16" stroke={GOLD} strokeWidth="1.2" />
      <path d="M46 82 L58 82 M52 78 L52 96" stroke={GOLD} strokeWidth="1.8" />
      <g transform="translate(26 102)"><circle r="4" fill={SKIN} /><path d="M-6 14 L-3 3 L3 3 L6 14Z" fill="#f4a6bd" /></g>
      <g transform="translate(74 102)"><circle r="4" fill={SKIN} /><path d="M-6 14 L-3 3 L3 3 L6 14Z" fill="#8ccaa6" /></g>
      <g transform="translate(30 36) rotate(-35)"><circle r="3" fill="none" stroke={GOLD} strokeWidth="1.4" /><path d="M3 0 h9" stroke={GOLD} strokeWidth="1.4" /></g>
    </>
  ),
  lovers: () => (
    <>
      <circle cx="50" cy="34" r="12" fill={GOLD} opacity="0.95" />
      <path d="M38 40 Q24 32 26 50 M62 40 Q76 32 74 50" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M0 104 Q50 90 100 104 L100 120 L0 120Z" fill="#9bd7b0" />
      <Person x={30} y={70} s={0.85} robe="#f4a6bd" hair="#8a5a3a" />
      <Person x={70} y={70} s={0.85} robe="#7aa8e8" hair="#3a2a2a" />
      <path d="M50 74 c-5 -5 -11 0 -6 6 l6 6 l6 -6 c5 -6 -1 -11 -6 -6Z" fill="#f08aa8" />
      <Spark x={50} y={56} r={2.6} fill="#fff" />
    </>
  ),
  chariot: () => (
    <>
      <path d="M22 46 Q50 22 78 46Z" fill="#6a4aa5" />
      <Spark x={34} y={42} r={2.4} /><Spark x={50} y={36} r={2.8} /><Spark x={66} y={42} r={2.4} />
      <path d="M28 46 v22 M72 46 v22" stroke={GOLD} strokeWidth="1.8" />
      <rect x="26" y="66" width="48" height="28" rx="4" fill="#8b72d0" />
      <Person x={50} y={64} s={0.7} robe="#e07a7a"></Person>
      <circle cx="36" cy="100" r="9" fill="none" stroke={GOLD_DEEP} strokeWidth="2.4" /><circle cx="64" cy="100" r="9" fill="none" stroke={GOLD_DEEP} strokeWidth="2.4" />
      <path d="M36 91 v18 M27 100 h18 M64 91 v18 M55 100 h18" stroke={GOLD_DEEP} strokeWidth="1" />
      <ellipse cx="20" cy="108" rx="9" ry="6" fill="#fff" /><ellipse cx="80" cy="108" rx="9" ry="6" fill="#2f2560" />
      <circle cx="14" cy="103" r="3.4" fill="#fff" /><circle cx="86" cy="103" r="3.4" fill="#2f2560" />
    </>
  ),
  strength: () => (
    <>
      <path d="M36 32 c0 -8 10 -8 14 0 c4 -8 14 -8 14 0 c0 8 -14 8 -14 0 c0 8 -14 8 -14 0Z" fill="none" stroke={GOLD} strokeWidth="1.8" transform="translate(0 -4)" />
      <path d="M0 106 Q50 92 100 106 L100 120 L0 120Z" fill="#9bd7b0" />
      <Person x={38} y={56} robe="#fff" hair="#d9a85a"><path d="M6 6 Q18 20 26 34" stroke={SKIN} strokeWidth="3" fill="none" /></Person>
      <circle cx="68" cy="90" r="15" fill="#e8a24a" />
      <circle cx="68" cy="90" r="10.5" fill="#f6c46a" />
      <circle cx="64" cy="88" r="1.3" fill={PLUM} /><circle cx="72" cy="88" r="1.3" fill={PLUM} />
      <path d="M65 94 q3 2.5 6 0" stroke={PLUM} strokeWidth="1.1" fill="none" />
      <path d="M72 104 q10 2 14 -6" stroke="#e8a24a" strokeWidth="3" fill="none" />
    </>
  ),
  hermit: () => (
    <>
      <path d="M0 110 L32 64 L50 86 L72 50 L100 110Z" fill="#cdbbf0" />
      <path d="M72 50 L80 64 L64 64Z" fill="#fff" />
      <Person x={42} y={62} robe="#8a8fb8" hair="#e5e5ee">
        <path d="M-9 -14 L0 -26 L9 -14Z" fill="#6c72a0" />
        <path d="M8 2 L18 10" stroke="#8a6a3a" strokeWidth="1.6" />
      </Person>
      <path d="M60 52 v-6 M60 52 h7 v9 h-7Z" stroke={GOLD_DEEP} strokeWidth="1" fill="#fff6dc" />
      <circle cx="63.5" cy="56.5" r="9" fill={GOLD} opacity="0.35" />
      <Spark x={63.5} y={56.5} r={4} />
      <path d="M62 84 L84 84" stroke="#8a6a3a" strokeWidth="1.6" />
      <path d="M4 112 q30 -8 92 0" stroke="#fff" strokeWidth="2" fill="none" opacity="0.8" />
    </>
  ),
  wheel: () => (
    <>
      <circle cx="50" cy="68" r="32" fill="#f1e6ff" stroke={GOLD_DEEP} strokeWidth="3" />
      <circle cx="50" cy="68" r="22" fill="none" stroke={GOLD} strokeWidth="1.4" />
      <circle cx="50" cy="68" r="5" fill={GOLD} />
      <g stroke={GOLD_DEEP} strokeWidth="1.6">
        <path d="M50 36 v64 M18 68 h64 M27 45 L73 91 M73 45 L27 91" />
      </g>
      <Spark x={50} y={26} r={3.4} /><circle cx="50" cy="106" r="3" fill={PLUM} /><circle cx="14" cy="68" r="2.6" fill="#7aa8e8" /><circle cx="86" cy="68" r="2.6" fill="#e07a7a" />
      <Clouds y={112} />
    </>
  ),
  justice: () => (
    <>
      <rect x="12" y="26" width="9" height="92" rx="2" fill="#8b72d0" /><rect x="79" y="26" width="9" height="92" rx="2" fill="#8b72d0" />
      <path d="M50 30 v62" stroke={GOLD_DEEP} strokeWidth="2.4" />
      <path d="M26 44 h48" stroke={GOLD_DEEP} strokeWidth="2.4" />
      <path d="M26 44 L18 64 h16Z M74 44 L66 64 h16Z" fill="none" stroke={GOLD_DEEP} strokeWidth="1.2" />
      <path d="M18 64 h16 q-8 8 -16 0Z M66 64 h16 q-8 8 -16 0Z" fill={GOLD} />
      <circle cx="50" cy="28" r="5" fill={GOLD} />
      <path d="M50 92 L50 110" stroke="#cfd8f0" strokeWidth="3" /><path d="M44 96 h12" stroke={GOLD} strokeWidth="2.4" />
      <Spark x={26} y={86} r={2.2} fill="#fff" /><Spark x={74} y={86} r={2.2} fill="#fff" />
    </>
  ),
  hanged: () => (
    <>
      <path d="M12 30 h76" stroke="#8a6a3a" strokeWidth="5" strokeLinecap="round" />
      <path d="M22 28 q-4 -8 -10 -4 M78 28 q4 -8 10 -4" stroke="#6fb08c" strokeWidth="2" fill="none" />
      <path d="M50 32 v18" stroke="#c9b48a" strokeWidth="1.6" />
      <g transform="translate(50 50) rotate(180)">
        <path d="M-6 30 L-4 6 Q0 2 4 6 L6 30Z" fill="#6aa0e8" />
        <circle cx="0" cy="-2" r="5.5" fill={SKIN} /><circle cx="0" cy="-2" r="10" fill="none" stroke={GOLD} strokeWidth="1.6" />
        <path d="M-6 6 L-12 14 M6 6 L12 14" stroke="#e07a7a" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <Spark x={22} y={70} r={2.6} fill="#fff" /><Spark x={78} y={84} r={2.4} />
      <path d="M0 114 Q50 104 100 114 L100 124 L0 124Z" fill="#9bd7b0" />
    </>
  ),
  death: () => (
    <>
      <rect x="10" y="52" width="14" height="64" rx="2" fill="#8b72d0" /><rect x="76" y="52" width="14" height="64" rx="2" fill="#8b72d0" />
      <path d="M10 52 l7 -10 l7 10Z M76 52 l7 -10 l7 10Z" fill="#6a4aa5" />
      <circle cx="50" cy="82" r="22" fill={GOLD} opacity="0.35" /><circle cx="50" cy="82" r="13" fill={GOLD} />
      <path d="M0 98 L100 98 L100 120 L0 120Z" fill="#7c63c4" />
      <path d="M30 120 L44 98 L56 98 L70 120Z" fill="#fff6dc" opacity="0.8" />
      <g transform="translate(50 60)">
        <path d="M0 0 c-6 -10 -2 -16 0 -18 c2 2 6 8 0 18Z" fill="#fff" /><path d="M0 0 c-10 -6 -16 -2 -18 0 c2 2 8 6 18 0Z" fill="#fff" />
        <path d="M0 0 c10 -6 16 -2 18 0 c-2 2 -8 6 -18 0Z" fill="#fff" /><circle r="3" fill={GOLD} />
        <path d="M0 3 v16" stroke="#6fb08c" strokeWidth="1.8" />
      </g>
      <path d="M32 40 q4 -6 8 0 M62 36 q4 -6 8 0" stroke="#fff" strokeWidth="1.6" fill="none" />
    </>
  ),
  temperance: () => (
    <>
      <path d="M50 22 m-14 10 q14 -14 28 0" stroke={GOLD} strokeWidth="2" fill="none" />
      <path d="M26 34 Q16 26 20 46 M74 34 Q84 26 80 46" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <Person x={50} y={54} robe="#7aa8e8" hair="#d9a85a">
        <path d="M-6 8 L-20 20 M6 8 L20 20" stroke={SKIN} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-24 18 h8 l-1 8 h-6Z" fill={GOLD} /><path d="M16 26 h8 l-1 8 h-6Z" fill={GOLD} />
      </Person>
      <path d="M22 44 Q40 54 70 62" stroke="#8fc4f2" strokeWidth="2" fill="none" strokeDasharray="3 2" />
      <path d="M0 108 Q50 96 100 108 L100 120 L0 120Z" fill="#9bd7b0" />
      <path d="M28 116 L40 90 L50 116Z" fill="#cdbbf0" /><Spark x={58} y={98} r={3.4} />
      <g fill="#a98ae0"><ellipse cx="14" cy="104" rx="2" ry="4" /><ellipse cx="86" cy="104" rx="2" ry="4" /></g>
    </>
  ),
  devil: () => (
    <>
      <circle cx="50" cy="54" r="22" fill="#3a2a66" />
      <path d="M34 40 q-12 -14 -2 -22 q0 10 10 14Z M66 40 q12 -14 2 -22 q0 10 -10 14Z" fill="#3a2a66" />
      <circle cx="43" cy="52" r="3.2" fill={GOLD} /><circle cx="57" cy="52" r="3.2" fill={GOLD} />
      <path d="M43 64 q7 5 14 0" stroke={GOLD} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <rect x="18" y="90" width="64" height="9" rx="2" fill="#6a4aa5" />
      <g stroke={GOLD_DEEP} strokeWidth="1.8" fill="none">
        <ellipse cx="32" cy="82" rx="4" ry="2.6" /><ellipse cx="40" cy="86" rx="4" ry="2.6" /><ellipse cx="60" cy="86" rx="4" ry="2.6" /><ellipse cx="68" cy="82" rx="4" ry="2.6" />
      </g>
      <g transform="translate(28 94)"><circle cy="6" r="4.4" fill={SKIN} /><path d="M-6 24 L-3 11 L3 11 L6 24Z" fill="#f4a6bd" /></g>
      <g transform="translate(72 94)"><circle cy="6" r="4.4" fill={SKIN} /><path d="M-6 24 L-3 11 L3 11 L6 24Z" fill="#7aa8e8" /></g>
      <Spark x={50} y={34} r={2.4} />
    </>
  ),
  tower: () => (
    <>
      <path d="M0 108 L26 82 L44 100 L72 72 L100 108 L100 120 L0 120Z" fill="#cdbbf0" />
      <path d="M36 112 L40 50 h20 l4 62Z" fill="#8b72d0" />
      <path d="M32 50 h36 l-4 -8 l-5 5 l-5 -9 l-4 9 l-5 -5Z" fill={GOLD} transform="translate(0 -4) rotate(-8 50 46)" />
      <rect x="46" y="64" width="8" height="10" rx="3" fill={CREAM} /><rect x="46" y="84" width="8" height="10" rx="3" fill={CREAM} />
      <path d="M72 22 L58 44 L66 44 L54 66" stroke={GOLD} strokeWidth="3.6" fill="none" strokeLinejoin="round" />
      <path d="M72 22 L58 44 L66 44 L54 66" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <Spark x={22} y={40} r={3} fill="#fff" /><Spark x={84} y={52} r={2.6} /><Spark x={30} y={64} r={2} />
      <circle cx="30" cy="78" r="1.6" fill={GOLD} /><circle cx="74" cy="90" r="1.6" fill={GOLD} />
    </>
  ),
  star: () => (
    <>
      <Spark x={50} y={44} r={22} />
      <Spark x={50} y={44} r={11} fill={CREAM} />
      <Spark x={20} y={32} r={5} fill="#fff" /><Spark x={80} y={34} r={5} fill="#fff" /><Spark x={14} y={60} r={3.2} /><Spark x={86} y={62} r={3.2} /><Spark x={30} y={22} r={3} /><Spark x={70} y={22} r={3} />
      <path d="M0 96 Q50 84 100 96 L100 120 L0 120Z" fill="#7aa8e8" opacity="0.75" />
      <Person x={36} y={72} s={0.8} robe="#f4a6bd" hair="#8a5a8a"><path d="M8 8 Q18 14 26 26" stroke={SKIN} strokeWidth="2.4" fill="none" /></Person>
      <path d="M62 96 q4 6 0 12 M70 96 q4 6 0 12" stroke="#fff" strokeWidth="1.6" fill="none" />
      <ellipse cx="74" cy="108" rx="16" ry="3.4" fill="#fff" opacity="0.5" />
    </>
  ),
  moon: () => (
    <>
      <circle cx="50" cy="48" r="26" fill={CREAM} opacity="0.35" />
      <circle cx="50" cy="48" r="17" fill={CREAM} />
      <path d="M50 31 a17 17 0 1 0 0 34 a12 17 0 1 1 0 -34Z" fill="#e8d9a8" opacity="0.6" />
      <circle cx="45" cy="46" r="1.3" fill={PLUM} /><circle cx="56" cy="46" r="1.3" fill={PLUM} /><path d="M45 54 q5.5 3 11 0" stroke={PLUM} strokeWidth="1" fill="none" />
      <rect x="12" y="62" width="12" height="42" rx="2" fill="#6a4aa5" /><rect x="76" y="62" width="12" height="42" rx="2" fill="#6a4aa5" />
      <path d="M12 62 h12 v-6 h-3 v3 h-2 v-3 h-2 v3 h-2 v-3 h-3Z M76 62 h12 v-6 h-3 v3 h-2 v-3 h-2 v3 h-2 v-3 h-3Z" fill="#8b72d0" />
      <path d="M44 120 Q50 108 38 100 Q30 94 46 90 Q60 86 54 74" stroke="#f3e3b8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="28" cy="112" rx="5" ry="3" fill="#cfd8f0" /><circle cx="24" cy="108" r="2.4" fill="#cfd8f0" /><ellipse cx="72" cy="112" rx="5" ry="3" fill="#2f2560" /><circle cx="76" cy="108" r="2.4" fill="#2f2560" />
      <Spark x={30} y={34} r={2.4} /><Spark x={72} y={30} r={2.4} />
    </>
  ),
  sun: () => (
    <>
      <g stroke={GOLD} strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          const pt = (r: number) => `${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`;
          return <path key={i} d={`M${pt(24)}L${pt(32)}`} />;
        })}
      </g>
      <circle cx="50" cy="50" r="19" fill={GOLD} />
      <circle cx="50" cy="50" r="14" fill="#f8dc8a" />
      <circle cx="44" cy="48" r="1.6" fill={PLUM} /><circle cx="56" cy="48" r="1.6" fill={PLUM} /><path d="M44 55 q6 5 12 0" stroke={PLUM} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <circle cx="39" cy="54" r="2.6" fill={ROSE} opacity="0.7" /><circle cx="61" cy="54" r="2.6" fill={ROSE} opacity="0.7" />
      <path d="M0 104 L100 104 L100 120 L0 120Z" fill="#9bd7b0" />
      {[18, 36, 64, 82].map((x) => (
        <g key={x}><path d={`M${x} 106 v-16`} stroke="#6fb08c" strokeWidth="1.6" /><circle cx={x} cy="88" r="5.6" fill={GOLD} /><circle cx={x} cy="88" r="2.4" fill="#8a5a2c" /></g>
      ))}
      <Person x={50} y={86} s={0.55} robe="#f4a6bd" />
    </>
  ),
  judgement: () => (
    <>
      <Clouds y={52} />
      <circle cx="50" cy="40" r="22" fill={GOLD} opacity="0.3" />
      <path d="M34 42 Q20 30 22 54 M66 42 Q80 30 78 54" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <Person x={50} y={34} s={0.9} robe="#e5dafb" hair="#d9a85a">
        <path d="M6 2 L26 -6" stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" /><path d="M24 -10 l10 -6 v14Z" fill={GOLD} />
      </Person>
      <path d="M40 18 h20" stroke={GOLD} strokeWidth="1.4" />
      {[22, 50, 78].map((x, i) => (
        <g key={x}>
          <rect x={x - 11} y="98" width="22" height="14" rx="2" fill="#8b72d0" />
          <circle cx={x} cy="88" r="4.2" fill={SKIN} /><path d={`M${x - 3} 98 L${x - 9} 82 M${x + 3} 98 L${x + 9} 82`} stroke={i === 1 ? "#f4a6bd" : "#7aa8e8"} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  world: () => (
    <>
      <ellipse cx="50" cy="70" rx="29" ry="40" fill="#f1e6ff" opacity="0.8" />
      <ellipse cx="50" cy="70" rx="29" ry="40" fill="none" stroke="#6fb08c" strokeWidth="5" />
      <ellipse cx="50" cy="70" rx="29" ry="40" fill="none" stroke="#9bd7b0" strokeWidth="1.6" strokeDasharray="2 3" />
      <path d="M44 106 q6 6 12 0" stroke={ROSE} strokeWidth="3" fill="none" /><path d="M44 34 q6 -6 12 0" stroke={ROSE} strokeWidth="3" fill="none" />
      <Person x={50} y={56} s={0.85} robe="#fff" hair="#a0683c"><path d="M-6 8 L-16 -2 M6 12 L16 22" stroke={SKIN} strokeWidth="2.4" strokeLinecap="round" /><path d="M-16 -2 L-18 -8" stroke={GOLD} strokeWidth="1.6" /></Person>
      <path d="M44 84 q-10 6 -4 12 M56 84 q10 6 4 12" stroke={ROSE} strokeWidth="2.6" fill="none" />
      <circle cx="14" cy="30" r="5" fill="#7aa8e8" /><circle cx="86" cy="30" r="5" fill="#e07a7a" /><circle cx="14" cy="112" r="5" fill={GOLD} /><circle cx="86" cy="112" r="5" fill="#9bd7b0" />
    </>
  ),
};

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

/** 로마 숫자가 길수록 번호표를 넓힌다. */
const badgeW = (no: number) => Math.max(12.4, ROMAN[no].length * 4.6 + 6);

type TarotArtProps = {
  id: TarotId;
  className?: string;
  /** 이름표를 뺀 그림만 쓰고 싶을 때. */
  hideName?: boolean;
};

/** 카드 한 장. 부모가 폭을 정하면 높이는 2:3으로 따라온다. */
export function TarotArt({ id, className, hideName = false }: TarotArtProps) {
  const card = tarotCard(id);
  const uid = useId().replace(/:/g, "");
  const tint = ELEMENT_TINT[card.element];
  const Scene = SCENES[id];
  return (
    <svg viewBox="0 0 100 150" role="img" aria-label={`${card.ko}, ${card.epithet}`} className={cn("block aspect-[2/3] h-auto w-full drop-shadow-sm", className)}>
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f78dc" />
          <stop offset="0.55" stopColor={LAV} />
          <stop offset="1" stopColor={tint.fill} />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <rect x="7" y="14" width="86" height="108" rx="6" />
        </clipPath>
      </defs>
      <rect x="1.5" y="1.5" width="97" height="147" rx="9" fill={CREAM} stroke={GOLD} strokeWidth="2.4" />
      <rect x="4.5" y="4.5" width="91" height="141" rx="7" fill="none" stroke={GOLD_DEEP} strokeWidth="0.6" opacity="0.7" />
      <rect x="7" y="14" width="86" height="108" rx="6" fill={`url(#sky-${uid})`} />
      <g clipPath={`url(#clip-${uid})`}>
        <circle cx="16" cy="24" r="0.9" fill="#fff" opacity="0.9" />
        <circle cx="84" cy="22" r="0.9" fill="#fff" opacity="0.9" />
        <circle cx="88" cy="48" r="0.7" fill="#fff" opacity="0.8" />
        <circle cx="12" cy="44" r="0.7" fill="#fff" opacity="0.8" />
        <Scene />
      </g>
      <rect x="7" y="14" width="86" height="108" rx="6" fill="none" stroke={GOLD} strokeWidth="1.4" />
      <rect x={50 - badgeW(card.no) / 2} y="3" width={badgeW(card.no)} height="12.4" rx="6.2" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="0.8" />
      <text x="50" y="11.6" textAnchor="middle" fontSize="7" fontWeight="700" fill={PLUM} style={{ fontFamily: "inherit" }}>
        {ROMAN[card.no]}
      </text>
      {!hideName && (
        <>
          <rect x="14" y="126" width="72" height="17" rx="8.5" fill={PLUM} opacity="0.92" />
          <text x="50" y="137.4" textAnchor="middle" fontSize={card.ko.length > 6 ? 6.4 : 8} fontWeight="700" fill={CREAM} style={{ fontFamily: "inherit" }}>
            {card.ko}
          </text>
        </>
      )}
    </svg>
  );
}

/** 아직 만나지 못한 카드. 번호와 물음표만 어슴푸레 보인다. */
export function TarotSilhouette({ no, className }: { no: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 150" role="img" aria-label="아직 만나지 못한 카드" className={cn("block aspect-[2/3] h-auto w-full", className)}>
      <rect x="1.5" y="1.5" width="97" height="147" rx="9" fill="#d9ceef" stroke="#b9a8de" strokeWidth="2" strokeDasharray="4 3" />
      <rect x="9" y="16" width="82" height="106" rx="6" fill="#c7b8e8" opacity="0.7" />
      <text x="50" y="82" textAnchor="middle" fontSize="34" fontWeight="700" fill="#fff" opacity="0.9" style={{ fontFamily: "inherit" }}>
        ?
      </text>
      <Spark x={26} y={36} r={3} fill="#fff" />
      <Spark x={76} y={100} r={3} fill="#fff" />
      <rect x={50 - badgeW(no) / 2} y="3" width={badgeW(no)} height="12.4" rx="6.2" fill="#c7b8e8" />
      <text x="50" y="11.6" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff" style={{ fontFamily: "inherit" }}>
        {ROMAN[no]}
      </text>
      <rect x="14" y="126" width="72" height="17" rx="8.5" fill="#b9a8de" opacity="0.7" />
    </svg>
  );
}

/** 뒷면. 달과 별을 금색으로 놓았다. */
export function TarotBack({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 150" role="img" aria-label="카드 뒷면" className={cn("block aspect-[2/3] h-auto w-full drop-shadow-sm", className)}>
      <rect x="1.5" y="1.5" width="97" height="147" rx="9" fill={PLUM} stroke={GOLD} strokeWidth="2.4" />
      <rect x="8" y="8" width="84" height="134" rx="6" fill="none" stroke={GOLD} strokeWidth="0.8" />
      <circle cx="50" cy="75" r="26" fill="none" stroke={GOLD} strokeWidth="1" />
      <path d="M58 56 a20 20 0 1 0 0 38 a15 20 0 1 1 0 -38Z" fill={GOLD} />
      <Spark x={50} y={26} r={6} />
      <Spark x={50} y={124} r={6} />
      <Spark x={20} y={75} r={3} /><Spark x={80} y={75} r={3} />
      <Spark x={22} y={34} r={2.4} fill={LAV} /><Spark x={78} y={34} r={2.4} fill={LAV} /><Spark x={22} y={116} r={2.4} fill={LAV} /><Spark x={78} y={116} r={2.4} fill={LAV} />
    </svg>
  );
}
