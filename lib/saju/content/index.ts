// 풀이 문장 지식 베이스의 진입점: 전체 조각, 결과에서 도달할 수 있는 필수 키, 금지 표현.

import { LIFE_STAGES, TEN_GODS } from "../knowledge/core";
import { BRANCHES } from "../knowledge/core";
import { THEMES, type Theme } from "../knowledge/themes";
import { ANNUAL_BRANCH_FRAGMENTS, ANNUAL_LIFE_STAGE_FRAGMENTS, ANNUAL_SHINSAL_FRAGMENTS, ANNUAL_STEM_FRAGMENTS } from "./annual-relations";
import { ANNUAL_TEN_GOD_FRAGMENTS } from "./annual-ten-god";
import type { Fragment } from "./fragment";
import {
  MONTHLY_TEN_GOD_FRAGMENTS,
  NATAL_SHINSAL_FRAGMENTS,
  SAMJAE_FRAGMENTS,
  THEME_NEUTRAL_FRAGMENTS,
  ZODIAC_FRAGMENTS,
} from "./natal-monthly-zodiac";
import { SHINSALS } from "../knowledge/shinsal";

export const ALL_FRAGMENTS: Fragment[] = [
  ...ANNUAL_TEN_GOD_FRAGMENTS,
  ...ANNUAL_BRANCH_FRAGMENTS,
  ...ANNUAL_STEM_FRAGMENTS,
  ...ANNUAL_LIFE_STAGE_FRAGMENTS,
  ...ANNUAL_SHINSAL_FRAGMENTS,
  ...NATAL_SHINSAL_FRAGMENTS,
  ...MONTHLY_TEN_GOD_FRAGMENTS,
  ...ZODIAC_FRAGMENTS,
  ...SAMJAE_FRAGMENTS,
  ...THEME_NEUTRAL_FRAGMENTS,
];

const POSITIONS = ["연", "월", "일", "시"] as const;
const ANNUAL_BRANCH_RELATIONS = ["육합", "삼합", "충", "형", "파", "해", "원진"] as const;
const ANNUAL_STEM_RELATIONS = ["천간합", "천간충"] as const;
/** 세운 지지 한 글자로 걸릴 수 있는 신살(지지 기준 신살만). */
const ANNUAL_BRANCH_SHINSALS = ["천을귀인", "문창귀인", "도화", "홍염", "역마", "화개", "양인", "공망"] as const;

export type RequiredSlot = { key: string; theme: Theme | null };

/** 결과 화면에서 도달할 수 있는 모든 (키, 테마) 자리. 각 자리에 노출 가능한 조각이 하나 이상 있어야 한다. */
export function requiredSlots(): RequiredSlot[] {
  const slots: RequiredSlot[] = [];
  for (const tenGod of TEN_GODS) for (const theme of THEMES) slots.push({ key: `annual.stem.tenGod.${tenGod}`, theme });
  for (const relation of ANNUAL_BRANCH_RELATIONS) for (const p of POSITIONS) slots.push({ key: `annual.branch.${relation}.${p}`, theme: null });
  for (const relation of ANNUAL_STEM_RELATIONS) for (const p of POSITIONS) slots.push({ key: `annual.stem.${relation}.${p}`, theme: null });
  for (const stage of LIFE_STAGES) slots.push({ key: `annual.lifeStage.${stage}`, theme: null });
  for (const shinsal of ANNUAL_BRANCH_SHINSALS) slots.push({ key: `annual.shinsal.${shinsal}`, theme: null });
  for (const shinsal of SHINSALS) slots.push({ key: `natal.shinsal.${shinsal}`, theme: null });
  for (const tenGod of TEN_GODS) slots.push({ key: `monthly.tenGod.${tenGod}`, theme: null });
  for (const branch of BRANCHES) slots.push({ key: `zodiac.${branch}`, theme: null });
  for (const phase of ["들삼재", "눌삼재", "날삼재", "none"]) slots.push({ key: `samjae.${phase}`, theme: null });
  for (const theme of THEMES) slots.push({ key: `theme.neutral.${theme}`, theme });
  return slots;
}

/** 슬롯을 채우는 조각인지. theme가 null인 슬롯은 키만 맞으면 된다. */
export function fillsSlot(fragment: Fragment, slot: RequiredSlot): boolean {
  return fragment.key === slot.key && (slot.theme === null || fragment.theme === slot.theme);
}

/**
 * 금지 표현. 운세를 단정하거나 불행을 고지하거나 금융·의료 판단을 권하는 표현을 막는다
 * (docs/decisions/interpretation-content.md).
 */
export const FORBIDDEN_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /반드시|무조건|틀림없이|절대로?|100%|확실히/, reason: "운세를 단정한다" },
  { pattern: /죽음|죽는|사망|요절|단명/, reason: "죽음을 고지한다" },
  { pattern: /이혼|파혼|이별수|사별/, reason: "관계의 불행을 단정한다" },
  { pattern: /질병|병원|수술|암\b|건강이 (크게|많이) 나빠/, reason: "건강·의료 판단을 건드린다" },
  { pattern: /사고수|교통사고|재난|화재/, reason: "사고를 고지한다" },
  { pattern: /파산|망한다|망할|빚더미|폭망/, reason: "재정 파탄을 고지한다" },
  { pattern: /불행|저주|액운|흉사|재앙/, reason: "공포를 조장한다" },
  { pattern: /주식|코인|가상화폐|부동산|대출을|투자하세요|투자해 보세요|매수|매도/, reason: "금융 판단을 권한다" },
  { pattern: /부적|굿을|살풀이/, reason: "대가를 요구하는 주술 행위를 권한다" },
];

/** 한 조각의 최대 길이(글자 수). 띠 카드와 모바일 화면에 들어가도록 제한한다. */
export const MAX_FRAGMENT_LENGTH = 120;
