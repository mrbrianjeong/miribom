// 띠와 삼재. 띠는 입춘 기준 연지로 정한다.

import type { Branch } from "./core";

export type SamjaePhase = "들삼재" | "눌삼재" | "날삼재";

// 띠 삼합 그룹 → 삼재가 드는 세 해의 지지(들 → 눌 → 날 순서).
const SAMJAE_YEARS: { group: Branch[]; years: [Branch, Branch, Branch] }[] = [
  { group: ["申", "子", "辰"], years: ["寅", "卯", "辰"] },
  { group: ["亥", "卯", "未"], years: ["巳", "午", "未"] },
  { group: ["寅", "午", "戌"], years: ["申", "酉", "戌"] },
  { group: ["巳", "酉", "丑"], years: ["亥", "子", "丑"] },
];

const PHASES: SamjaePhase[] = ["들삼재", "눌삼재", "날삼재"];

/** 띠(연지)와 대상 해의 지지로 삼재 단계를 구한다. 삼재가 아니면 null. */
export function samjaePhase(birthYearBranch: Branch, targetYearBranch: Branch): SamjaePhase | null {
  const entry = SAMJAE_YEARS.find((s) => s.group.includes(birthYearBranch));
  if (!entry) return null;
  const index = entry.years.indexOf(targetYearBranch);
  return index < 0 ? null : PHASES[index];
}
