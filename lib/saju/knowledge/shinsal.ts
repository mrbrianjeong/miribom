// 상용 신살 12종의 판정표.
// 삼합 기준 신살(도화·역마·화개)은 일지와 연지를 모두 기준으로 본다(spec "Assumptions").

import { BRANCHES, SIXTY_GANZHI, type Branch, type GanZhi, type Stem } from "./core";
import { BRANCH_GWIMUN, BRANCH_WONJIN, THREE_HARMONIES } from "./relations";

export const SHINSALS = [
  "천을귀인", "문창귀인", "도화", "홍염", "역마", "화개",
  "양인", "백호", "괴강", "공망", "원진", "귀문",
] as const;
export type Shinsal = (typeof SHINSALS)[number];

/** 일간 기준으로 해당 지지가 있으면 성립하는 신살. */
export const BY_DAY_STEM: Record<"천을귀인" | "문창귀인" | "홍염" | "양인", Partial<Record<Stem, Branch[]>>> = {
  천을귀인: {
    甲: ["丑", "未"], 戊: ["丑", "未"], 庚: ["丑", "未"],
    乙: ["子", "申"], 己: ["子", "申"],
    丙: ["亥", "酉"], 丁: ["亥", "酉"],
    辛: ["寅", "午"],
    壬: ["巳", "卯"], 癸: ["巳", "卯"],
  },
  문창귀인: {
    甲: ["巳"], 乙: ["午"], 丙: ["申"], 丁: ["酉"], 戊: ["申"],
    己: ["酉"], 庚: ["亥"], 辛: ["子"], 壬: ["寅"], 癸: ["卯"],
  },
  홍염: {
    甲: ["午"], 乙: ["午"], 丙: ["寅"], 丁: ["未"], 戊: ["辰"],
    己: ["辰"], 庚: ["戌"], 辛: ["酉"], 壬: ["子"], 癸: ["申"],
  },
  // 양인은 양간만 둔다.
  양인: { 甲: ["卯"], 丙: ["午"], 戊: ["午"], 庚: ["酉"], 壬: ["子"] },
};

/** 삼합의 왕지를 기준으로 한 신살 지지. 키는 삼합 왕지(子·卯·午·酉). */
export const BY_TRIAD: Record<"도화" | "역마" | "화개", Record<"子" | "卯" | "午" | "酉", Branch>> = {
  // 申子辰 → 酉, 亥卯未 → 子, 寅午戌 → 卯, 巳酉丑 → 午
  도화: { 子: "酉", 卯: "子", 午: "卯", 酉: "午" },
  // 申子辰 → 寅, 亥卯未 → 巳, 寅午戌 → 申, 巳酉丑 → 亥
  역마: { 子: "寅", 卯: "巳", 午: "申", 酉: "亥" },
  // 申子辰 → 辰, 亥卯未 → 未, 寅午戌 → 戌, 巳酉丑 → 丑
  화개: { 子: "辰", 卯: "未", 午: "戌", 酉: "丑" },
};

/** 기준 지지가 속한 삼합의 왕지. */
export function triadCenterOf(branch: Branch): "子" | "卯" | "午" | "酉" {
  const triad = THREE_HARMONIES.find((t) => t.branches.includes(branch));
  if (!triad) throw new Error(`${branch} has no 삼합 group`);
  return triad.center as "子" | "卯" | "午" | "酉";
}

/** 기준 지지(일지 또는 연지)로 본 도화·역마·화개 지지. */
export function triadShinsalBranch(kind: "도화" | "역마" | "화개", basis: Branch): Branch {
  return BY_TRIAD[kind][triadCenterOf(basis)];
}

/** 간지 자체로 성립하는 신살. */
export const BY_GANZHI: Record<"백호" | "괴강", GanZhi[]> = {
  백호: ["甲辰", "乙未", "丙戌", "丁丑", "戊辰", "壬戌", "癸丑"],
  괴강: ["庚辰", "庚戌", "壬辰", "壬戌", "戊戌"],
};

/** 일주가 속한 순(旬)의 공망 지지 두 개. */
export function gongmangOf(dayGanZhi: GanZhi): [Branch, Branch] {
  const index = SIXTY_GANZHI.indexOf(dayGanZhi);
  if (index < 0) throw new Error(`${dayGanZhi} is not a valid 60갑자`);
  const xunStartBranch = (index - (index % 10)) % 12;
  return [BRANCHES[(xunStartBranch + 10) % 12], BRANCHES[(xunStartBranch + 11) % 12]];
}

/** 두 지지가 원진·귀문 관계인지. */
export const PAIR_SHINSAL: Record<"원진" | "귀문", [Branch, Branch][]> = {
  원진: BRANCH_WONJIN,
  귀문: BRANCH_GWIMUN,
};
