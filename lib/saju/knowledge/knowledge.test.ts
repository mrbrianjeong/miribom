import { describe, expect, it } from "vitest";

import {
  BRANCH_INFO,
  BRANCHES,
  ganZhiIndex,
  lifeStageOf,
  SIXTY_GANZHI,
  STEMS,
  TEN_GODS,
  tenGodOf,
  tenGodOfBranch,
} from "./core";
import { branchRelations, stemRelations } from "./relations";
import { gongmangOf, triadShinsalBranch } from "./shinsal";
import { samjaePhase } from "./zodiac";

describe("간지 기초표", () => {
  it("60갑자는 甲子로 시작해 癸亥로 끝난다", () => {
    expect(SIXTY_GANZHI).toHaveLength(60);
    expect(new Set(SIXTY_GANZHI).size).toBe(60);
    expect(SIXTY_GANZHI[0]).toBe("甲子");
    expect(SIXTY_GANZHI[59]).toBe("癸亥");
  });

  it("2027년 연주 丁未는 (연도-4) mod 60 자리에 있다", () => {
    expect(ganZhiIndex("丁", "未")).toBe((2027 - 4) % 60);
  });

  it("모든 지지의 지장간 일수 합은 30이고 마지막이 정기다", () => {
    for (const branch of BRANCHES) {
      const hidden = BRANCH_INFO[branch].hiddenStems;
      expect(hidden.reduce((sum, h) => sum + h.days, 0)).toBe(30);
      expect(hidden[hidden.length - 1].role).toBe("정기");
    }
  });

  it("午의 지장간은 丙10·己9·丁11이다", () => {
    expect(BRANCH_INFO.午.hiddenStems.map((h) => `${h.stem}${h.days}`)).toEqual(["丙10", "己9", "丁11"]);
  });
});

describe("십성", () => {
  it.each([
    ["甲", "甲", "비견"], ["甲", "乙", "겁재"], ["甲", "丙", "식신"], ["甲", "丁", "상관"],
    ["甲", "戊", "편재"], ["甲", "己", "정재"], ["甲", "庚", "편관"], ["甲", "辛", "정관"],
    ["甲", "壬", "편인"], ["甲", "癸", "정인"],
    ["丁", "癸", "편관"], ["癸", "丁", "편재"], ["庚", "丁", "정관"], ["戊", "丁", "정인"],
  ] as const)("일간 %s에게 %s는 %s다", (day, other, expected) => {
    expect(tenGodOf(day, other)).toBe(expected);
  });

  it("2027 세운 천간 丁은 열 일간에게 열 가지 십성으로 모두 다르게 온다", () => {
    const gods = STEMS.map((day) => tenGodOf(day, "丁"));
    expect(new Set(gods).size).toBe(TEN_GODS.length);
  });

  it("지지 십성은 정기로 본다: 일간 甲에게 子(정기 癸)는 정인, 巳(정기 丙)는 식신", () => {
    expect(tenGodOfBranch("甲", "子")).toBe("정인");
    expect(tenGodOfBranch("甲", "巳")).toBe("식신");
  });
});

describe("십이운성 (양순음역)", () => {
  it.each([
    ["甲", "亥", "장생"], ["甲", "寅", "건록"], ["甲", "卯", "제왕"], ["甲", "未", "묘"],
    ["乙", "午", "장생"], ["乙", "卯", "건록"], ["乙", "寅", "제왕"], ["乙", "戌", "묘"],
    ["丙", "寅", "장생"], ["丙", "午", "제왕"], ["丁", "酉", "장생"], ["丁", "未", "관대"],
    ["戊", "巳", "건록"], ["己", "午", "건록"], ["庚", "申", "건록"], ["辛", "子", "장생"],
    ["壬", "子", "제왕"], ["癸", "子", "건록"], ["癸", "未", "묘"],
  ] as const)("%s 일간의 %s는 %s", (stem, branch, expected) => {
    expect(lifeStageOf(stem, branch)).toBe(expected);
  });
});

describe("합충형파해", () => {
  it("2027 세운 지지 未와 원국 지지의 관계", () => {
    expect(branchRelations("午", "未")).toEqual(["육합"]);
    expect(branchRelations("丑", "未")).toEqual(["충", "형"]);
    expect(branchRelations("戌", "未")).toEqual(["형", "파"]);
    expect(branchRelations("子", "未")).toEqual(["해", "원진"]);
    expect(branchRelations("卯", "未")).toEqual(["삼합"]);
    // 왕지 卯 없이 亥未만 만나면 반합으로 보지 않는다.
    expect(branchRelations("亥", "未")).toEqual([]);
    expect(branchRelations("未", "未")).toEqual([]);
  });

  it("자형은 같은 글자끼리만 성립한다", () => {
    expect(branchRelations("午", "午")).toEqual(["형"]);
    expect(branchRelations("子", "子")).toEqual([]);
  });

  it("세운 천간 丁은 壬과 합, 癸와 충", () => {
    expect(stemRelations("丁", "壬")).toEqual(["천간합"]);
    expect(stemRelations("丁", "癸")).toEqual(["천간충"]);
    expect(stemRelations("丁", "甲")).toEqual([]);
  });
});

describe("신살과 삼재", () => {
  it("공망은 일주가 속한 순에서 남는 두 지지다", () => {
    expect(gongmangOf("甲子")).toEqual(["戌", "亥"]);
    expect(gongmangOf("癸酉")).toEqual(["戌", "亥"]);
    expect(gongmangOf("甲戌")).toEqual(["申", "酉"]);
    expect(gongmangOf("甲寅")).toEqual(["子", "丑"]);
  });

  it("도화·역마·화개는 기준 지지의 삼합으로 정한다", () => {
    expect(triadShinsalBranch("도화", "子")).toBe("酉");
    expect(triadShinsalBranch("도화", "未")).toBe("子");
    expect(triadShinsalBranch("역마", "寅")).toBe("申");
    expect(triadShinsalBranch("화개", "巳")).toBe("丑");
  });

  it("2027 未년 날삼재는 돼지·토끼·양띠다", () => {
    expect(samjaePhase("亥", "未")).toBe("날삼재");
    expect(samjaePhase("卯", "未")).toBe("날삼재");
    expect(samjaePhase("未", "未")).toBe("날삼재");
    expect(samjaePhase("亥", "巳")).toBe("들삼재");
    expect(samjaePhase("子", "未")).toBeNull();
  });
});
