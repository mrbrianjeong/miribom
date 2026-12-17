// 천간·지지 사이의 합충형파해 관계표.
// 반합 인정 범위는 spec "Assumptions"를 따른다(삼합은 왕지 포함 두 글자만, 방합 반합은 불인정).

import type { Branch, Element, Stem } from "./core";

export type StemCombination = { pair: [Stem, Stem]; element: Element };

/** 천간합. 화(化) 여부는 월령 조건으로 따로 판단한다. */
export const STEM_COMBINATIONS: StemCombination[] = [
  { pair: ["甲", "己"], element: "토" },
  { pair: ["乙", "庚"], element: "금" },
  { pair: ["丙", "辛"], element: "수" },
  { pair: ["丁", "壬"], element: "목" },
  { pair: ["戊", "癸"], element: "화" },
];

/** 천간충. 戊己는 충을 두지 않는다. */
export const STEM_CLASHES: [Stem, Stem][] = [
  ["甲", "庚"],
  ["乙", "辛"],
  ["丙", "壬"],
  ["丁", "癸"],
];

export type BranchCombination = { pair: [Branch, Branch]; element: Element };

/** 지지 육합. 午未합은 화로 본다(토로 보는 견해도 있다). */
export const SIX_COMBINATIONS: BranchCombination[] = [
  { pair: ["子", "丑"], element: "토" },
  { pair: ["寅", "亥"], element: "목" },
  { pair: ["卯", "戌"], element: "화" },
  { pair: ["辰", "酉"], element: "금" },
  { pair: ["巳", "申"], element: "수" },
  { pair: ["午", "未"], element: "화" },
];

export type BranchTriad = { branches: [Branch, Branch, Branch]; center: Branch; element: Element };

/** 삼합. 가운데 글자가 왕지다. */
export const THREE_HARMONIES: BranchTriad[] = [
  { branches: ["申", "子", "辰"], center: "子", element: "수" },
  { branches: ["亥", "卯", "未"], center: "卯", element: "목" },
  { branches: ["寅", "午", "戌"], center: "午", element: "화" },
  { branches: ["巳", "酉", "丑"], center: "酉", element: "금" },
];

/** 방합. 세 글자가 모두 있을 때만 인정한다. */
export const DIRECTIONAL_COMBINATIONS: { branches: [Branch, Branch, Branch]; element: Element }[] = [
  { branches: ["寅", "卯", "辰"], element: "목" },
  { branches: ["巳", "午", "未"], element: "화" },
  { branches: ["申", "酉", "戌"], element: "금" },
  { branches: ["亥", "子", "丑"], element: "수" },
];

export const BRANCH_CLASHES: [Branch, Branch][] = [
  ["子", "午"], ["丑", "未"], ["寅", "申"], ["卯", "酉"], ["辰", "戌"], ["巳", "亥"],
];

/** 형. 삼형은 두 글자만 만나도 형으로 본다. */
export const BRANCH_PUNISHMENTS: { branches: Branch[]; kind: "무은지형" | "지세지형" | "무례지형" | "자형" }[] = [
  { branches: ["寅", "巳", "申"], kind: "무은지형" },
  { branches: ["丑", "戌", "未"], kind: "지세지형" },
  { branches: ["子", "卯"], kind: "무례지형" },
  { branches: ["辰", "辰"], kind: "자형" },
  { branches: ["午", "午"], kind: "자형" },
  { branches: ["酉", "酉"], kind: "자형" },
  { branches: ["亥", "亥"], kind: "자형" },
];

export const BRANCH_BREAKS: [Branch, Branch][] = [
  ["子", "酉"], ["丑", "辰"], ["寅", "亥"], ["卯", "午"], ["巳", "申"], ["未", "戌"],
];

export const BRANCH_HARMS: [Branch, Branch][] = [
  ["子", "未"], ["丑", "午"], ["寅", "巳"], ["卯", "辰"], ["申", "亥"], ["酉", "戌"],
];

export const BRANCH_WONJIN: [Branch, Branch][] = [
  ["子", "未"], ["丑", "午"], ["寅", "酉"], ["卯", "申"], ["辰", "亥"], ["巳", "戌"],
];

export const BRANCH_GWIMUN: [Branch, Branch][] = [
  ["子", "酉"], ["丑", "午"], ["寅", "未"], ["卯", "申"], ["辰", "亥"], ["巳", "戌"],
];

export type BranchRelationKind = "육합" | "삼합" | "충" | "형" | "파" | "해" | "원진";

function samePair<T>(pair: readonly T[], a: T, b: T): boolean {
  return (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a);
}

/** 두 지지 사이에 성립하는 관계를 모두 돌려준다. 삼합은 왕지를 포함한 반합만 센다. */
export function branchRelations(a: Branch, b: Branch): BranchRelationKind[] {
  const found: BranchRelationKind[] = [];
  if (SIX_COMBINATIONS.some((c) => samePair(c.pair, a, b))) found.push("육합");
  if (
    a !== b &&
    THREE_HARMONIES.some((t) => t.branches.includes(a) && t.branches.includes(b) && (a === t.center || b === t.center))
  ) {
    found.push("삼합");
  }
  if (BRANCH_CLASHES.some((p) => samePair(p, a, b))) found.push("충");
  if (
    BRANCH_PUNISHMENTS.some((p) =>
      p.kind === "자형" ? a === b && p.branches[0] === a : a !== b && p.branches.includes(a) && p.branches.includes(b),
    )
  ) {
    found.push("형");
  }
  if (BRANCH_BREAKS.some((p) => samePair(p, a, b))) found.push("파");
  if (BRANCH_HARMS.some((p) => samePair(p, a, b))) found.push("해");
  if (BRANCH_WONJIN.some((p) => samePair(p, a, b))) found.push("원진");
  return found;
}

export type StemRelationKind = "천간합" | "천간충";

export function stemRelations(a: Stem, b: Stem): StemRelationKind[] {
  const found: StemRelationKind[] = [];
  if (STEM_COMBINATIONS.some((c) => samePair(c.pair, a, b))) found.push("천간합");
  if (STEM_CLASHES.some((p) => samePair(p, a, b))) found.push("천간충");
  return found;
}
