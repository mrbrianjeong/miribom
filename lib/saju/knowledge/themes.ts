// 십성과 원국 자리를 20–30대 관심 테마로 묶는 매핑.
// 건강은 의료 판단으로 읽힐 수 있어 테마로 두지 않는다(spec "Assumptions").

import type { TenGod } from "./core";

export const THEMES = ["연애", "커리어", "재물", "관계", "자기계발"] as const;
export type Theme = (typeof THEMES)[number];

export type Gender = "남" | "여";

export const TEN_GOD_GROUPS = ["비겁", "식상", "재성", "관성", "인성"] as const;
export type TenGodGroup = (typeof TEN_GOD_GROUPS)[number];

export const TEN_GOD_GROUP: Record<TenGod, TenGodGroup> = {
  비견: "비겁", 겁재: "비겁",
  식신: "식상", 상관: "식상",
  편재: "재성", 정재: "재성",
  편관: "관성", 정관: "관성",
  편인: "인성", 정인: "인성",
};

/**
 * 십성 그룹이 주로 움직이는 테마. 첫 번째가 가장 강하게 걸리는 테마다.
 * 연애는 전통적으로 남성은 재성, 여성은 관성을 배우자·이성의 별로 본다.
 */
export function themesOfGroup(group: TenGodGroup, gender: Gender): Theme[] {
  switch (group) {
    case "비겁":
      return ["관계", "자기계발"];
    case "식상":
      return ["자기계발", "커리어", "연애"];
    case "재성":
      return gender === "남" ? ["재물", "연애", "커리어"] : ["재물", "커리어"];
    case "관성":
      return gender === "여" ? ["커리어", "연애", "관계"] : ["커리어", "관계"];
    case "인성":
      return ["자기계발", "관계"];
  }
}

export type PillarPosition = "연" | "월" | "일" | "시";

/** 원국 자리가 상징하는 삶의 영역. 세운 지지와의 관계를 테마로 옮길 때 쓴다. */
export const PILLAR_THEME: Record<PillarPosition, Theme> = {
  연: "관계", // 가족, 윗사람, 바깥 환경
  월: "커리어", // 사회, 직장, 일
  일: "연애", // 나 자신과 가까운 짝
  시: "자기계발", // 미래, 계획, 결과
};
