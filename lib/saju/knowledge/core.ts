// Basic 명리 building blocks: 오행, 음양, 천간, 지지, 60갑자, 지장간, 십성, 십이운성.
// Values follow docs/specs/saju-free-fortune/spec.md "Assumptions"
// (午 지장간 丙10·己9·丁11, 양순음역 십이운성).

export const ELEMENTS = ["목", "화", "토", "금", "수"] as const;
export type Element = (typeof ELEMENTS)[number];

export type YinYang = "양" | "음";

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export type Stem = (typeof STEMS)[number];

export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export type Branch = (typeof BRANCHES)[number];

export type StemInfo = {
  stem: Stem;
  hangul: string;
  element: Element;
  yinYang: YinYang;
};

export const STEM_INFO: Record<Stem, StemInfo> = {
  甲: { stem: "甲", hangul: "갑", element: "목", yinYang: "양" },
  乙: { stem: "乙", hangul: "을", element: "목", yinYang: "음" },
  丙: { stem: "丙", hangul: "병", element: "화", yinYang: "양" },
  丁: { stem: "丁", hangul: "정", element: "화", yinYang: "음" },
  戊: { stem: "戊", hangul: "무", element: "토", yinYang: "양" },
  己: { stem: "己", hangul: "기", element: "토", yinYang: "음" },
  庚: { stem: "庚", hangul: "경", element: "금", yinYang: "양" },
  辛: { stem: "辛", hangul: "신", element: "금", yinYang: "음" },
  壬: { stem: "壬", hangul: "임", element: "수", yinYang: "양" },
  癸: { stem: "癸", hangul: "계", element: "수", yinYang: "음" },
};

export type HiddenStemRole = "여기" | "중기" | "정기";

export type HiddenStem = {
  stem: Stem;
  role: HiddenStemRole;
  days: number;
};

export type BranchInfo = {
  branch: Branch;
  hangul: string;
  element: Element;
  // 체(體) 기준 음양: 子부터 양·음이 번갈아 온다.
  yinYang: YinYang;
  zodiac: string;
  // 여기 → 중기 → 정기 순서. 일수 합은 30이다.
  hiddenStems: HiddenStem[];
};

export const BRANCH_INFO: Record<Branch, BranchInfo> = {
  子: { branch: "子", hangul: "자", element: "수", yinYang: "양", zodiac: "쥐", hiddenStems: [{ stem: "壬", role: "여기", days: 10 }, { stem: "癸", role: "정기", days: 20 }] },
  丑: { branch: "丑", hangul: "축", element: "토", yinYang: "음", zodiac: "소", hiddenStems: [{ stem: "癸", role: "여기", days: 9 }, { stem: "辛", role: "중기", days: 3 }, { stem: "己", role: "정기", days: 18 }] },
  寅: { branch: "寅", hangul: "인", element: "목", yinYang: "양", zodiac: "호랑이", hiddenStems: [{ stem: "戊", role: "여기", days: 7 }, { stem: "丙", role: "중기", days: 7 }, { stem: "甲", role: "정기", days: 16 }] },
  卯: { branch: "卯", hangul: "묘", element: "목", yinYang: "음", zodiac: "토끼", hiddenStems: [{ stem: "甲", role: "여기", days: 10 }, { stem: "乙", role: "정기", days: 20 }] },
  辰: { branch: "辰", hangul: "진", element: "토", yinYang: "양", zodiac: "용", hiddenStems: [{ stem: "乙", role: "여기", days: 9 }, { stem: "癸", role: "중기", days: 3 }, { stem: "戊", role: "정기", days: 18 }] },
  巳: { branch: "巳", hangul: "사", element: "화", yinYang: "음", zodiac: "뱀", hiddenStems: [{ stem: "戊", role: "여기", days: 7 }, { stem: "庚", role: "중기", days: 7 }, { stem: "丙", role: "정기", days: 16 }] },
  午: { branch: "午", hangul: "오", element: "화", yinYang: "양", zodiac: "말", hiddenStems: [{ stem: "丙", role: "여기", days: 10 }, { stem: "己", role: "중기", days: 9 }, { stem: "丁", role: "정기", days: 11 }] },
  未: { branch: "未", hangul: "미", element: "토", yinYang: "음", zodiac: "양", hiddenStems: [{ stem: "丁", role: "여기", days: 9 }, { stem: "乙", role: "중기", days: 3 }, { stem: "己", role: "정기", days: 18 }] },
  申: { branch: "申", hangul: "신", element: "금", yinYang: "양", zodiac: "원숭이", hiddenStems: [{ stem: "戊", role: "여기", days: 7 }, { stem: "壬", role: "중기", days: 7 }, { stem: "庚", role: "정기", days: 16 }] },
  酉: { branch: "酉", hangul: "유", element: "금", yinYang: "음", zodiac: "닭", hiddenStems: [{ stem: "庚", role: "여기", days: 10 }, { stem: "辛", role: "정기", days: 20 }] },
  戌: { branch: "戌", hangul: "술", element: "토", yinYang: "양", zodiac: "개", hiddenStems: [{ stem: "辛", role: "여기", days: 9 }, { stem: "丁", role: "중기", days: 3 }, { stem: "戊", role: "정기", days: 18 }] },
  亥: { branch: "亥", hangul: "해", element: "수", yinYang: "음", zodiac: "돼지", hiddenStems: [{ stem: "戊", role: "여기", days: 7 }, { stem: "甲", role: "중기", days: 7 }, { stem: "壬", role: "정기", days: 16 }] },
};

/** 지지의 정기(본기). 지지의 십성은 정기 천간으로 본다. */
export function mainHiddenStem(branch: Branch): Stem {
  const stems = BRANCH_INFO[branch].hiddenStems;
  return stems[stems.length - 1].stem;
}

export type GanZhi = `${Stem}${Branch}`;

/** 60갑자. 인덱스 0이 甲子, 59가 癸亥다. */
export const SIXTY_GANZHI: GanZhi[] = Array.from({ length: 60 }, (_, i) => `${STEMS[i % 10]}${BRANCHES[i % 12]}` as GanZhi);

export function ganZhiIndex(stem: Stem, branch: Branch): number {
  const index = SIXTY_GANZHI.indexOf(`${stem}${branch}`);
  if (index < 0) throw new Error(`${stem}${branch} is not a valid 60갑자 pair`);
  return index;
}

const GENERATES: Record<Element, Element> = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const CONTROLS: Record<Element, Element> = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };

/** 상생: a가 b를 생하는가. */
export function generates(a: Element, b: Element): boolean {
  return GENERATES[a] === b;
}

/** 상극: a가 b를 극하는가. */
export function controls(a: Element, b: Element): boolean {
  return CONTROLS[a] === b;
}

export const TEN_GODS = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"] as const;
export type TenGod = (typeof TEN_GODS)[number];

export const TEN_GOD_HANJA: Record<TenGod, string> = {
  비견: "比肩", 겁재: "劫財", 식신: "食神", 상관: "傷官", 편재: "偏財",
  정재: "正財", 편관: "偏官", 정관: "正官", 편인: "偏印", 정인: "正印",
};

/** 일간 기준으로 다른 천간의 십성을 구한다. 음양이 같으면 편(비견·식신·편재·편관·편인), 다르면 정. */
export function tenGodOf(dayStem: Stem, other: Stem): TenGod {
  const me = STEM_INFO[dayStem];
  const it = STEM_INFO[other];
  const same = me.yinYang === it.yinYang;
  if (me.element === it.element) return same ? "비견" : "겁재";
  if (generates(me.element, it.element)) return same ? "식신" : "상관";
  if (controls(me.element, it.element)) return same ? "편재" : "정재";
  if (controls(it.element, me.element)) return same ? "편관" : "정관";
  return same ? "편인" : "정인";
}

/** 지지의 십성은 정기 천간으로 구한다. */
export function tenGodOfBranch(dayStem: Stem, branch: Branch): TenGod {
  return tenGodOf(dayStem, mainHiddenStem(branch));
}

export const LIFE_STAGES = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"] as const;
export type LifeStage = (typeof LIFE_STAGES)[number];

// 각 천간의 장생 지지. 戊는 丙을, 己는 丁을 따른다(화토동법).
const JANGSAENG: Record<Stem, Branch> = {
  甲: "亥", 丙: "寅", 戊: "寅", 庚: "巳", 壬: "申",
  乙: "午", 丁: "酉", 己: "酉", 辛: "子", 癸: "卯",
};

/** 십이운성. 양간은 순행, 음간은 역행한다(양순음역). */
export function lifeStageOf(stem: Stem, branch: Branch): LifeStage {
  const start = BRANCHES.indexOf(JANGSAENG[stem]);
  const target = BRANCHES.indexOf(branch);
  const forward = STEM_INFO[stem].yinYang === "양";
  const steps = forward ? (target - start + 12) % 12 : (start - target + 12) % 12;
  return LIFE_STAGES[steps];
}
