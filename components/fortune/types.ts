// Screen-side contract for the free fortune input and result screens.
//
// These are display-ready view models: the calculation engine (lib/saju) is
// expected to produce them (directly or through a thin adapter) so the screens
// only render. Primitive names (Stem, Branch, TenGod, ...) come from the shared
// knowledge base so the engine and the screens spell them the same way.

import type {
  Branch,
  Element,
  GanZhi,
  HiddenStemRole,
  LifeStage,
  Stem,
  TenGod,
  YinYang,
} from "@/lib/saju/knowledge/core";
import type { Gender, PillarPosition, Theme } from "@/lib/saju/knowledge/themes";
import type { SamjaePhase } from "@/lib/saju/knowledge/zodiac";

export type { Gender, PillarPosition, Theme };

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

export type FortuneSubject = "self" | "acquaintance";
export type CalendarType = "solar" | "lunar";

/** 국내 17개 시·도. 해외 출생과 미입력은 null(서울 기준). */
export const BIRTH_REGIONS = [
  "서울특별시",
  "부산광역시",
  "대구광역시",
  "인천광역시",
  "광주광역시",
  "대전광역시",
  "울산광역시",
  "세종특별자치시",
  "경기도",
  "강원특별자치도",
  "충청북도",
  "충청남도",
  "전북특별자치도",
  "전라남도",
  "경상북도",
  "경상남도",
  "제주특별자치도",
] as const;
export type BirthRegion = (typeof BIRTH_REGIONS)[number];

export type FortuneInput = {
  subject: FortuneSubject;
  name: string;
  calendar: CalendarType;
  /** YYYY-MM-DD. For lunar input this is the lunar date as typed. */
  birthDate: string;
  /** Only meaningful when calendar is "lunar". */
  isLeapMonth: boolean;
  /** HH:mm local wall-clock time, or null when the user chose "모름". */
  birthTime: string | null;
  gender: Gender;
  /** null = 선택 안 함(서울 기준). */
  birthRegion: BirthRegion | null;
};

// ---------------------------------------------------------------------------
// Result
// ---------------------------------------------------------------------------

export type StemCell = {
  char: Stem;
  hangul: string;
  element: Element;
  yinYang: YinYang;
  /** Ten god relative to the day stem. The day stem itself is "일간". */
  tenGod: TenGod | "일간";
};

export type BranchCell = {
  char: Branch;
  hangul: string;
  element: Element;
  yinYang: YinYang;
  /** Ten god of the branch's main hidden stem relative to the day stem. */
  tenGod: TenGod;
};

export type HiddenStemCell = {
  stem: Stem;
  role: HiddenStemRole;
  days: number;
};

export type NatalPillar = {
  position: PillarPosition;
  stem: StemCell;
  branch: BranchCell;
  /** 여기 → 중기 → 정기 order. */
  hiddenStems: HiddenStemCell[];
  /** 십이운성 of the day stem on this pillar's branch. */
  lifeStage: LifeStage;
};

/** A rule hit with the evidence shown next to it, e.g. "일지 午 · 시지 午". */
export type RuleHit = {
  label: string;
  basis: string;
};

export type NatalChart = {
  /** Always ordered 시 → 일 → 월 → 연. The 시 pillar is absent when birth time is unknown. */
  pillars: NatalPillar[];
  hourKnown: boolean;
  /** Count of stems + branches per element (8 chars, or 6 without the hour pillar). */
  elementCounts: Record<Element, number>;
  /** 합충형파해 inside the natal chart. */
  relations: RuleHit[];
  /** 신살, with the basis (일지/연지 기준) in `basis`. */
  shinsal: RuleHit[];
};

export type TimeCorrection = {
  /** As entered, e.g. "1995-08-17 13:20". null when birth time is unknown. */
  inputDateTime: string | null;
  /** Solar date used for calculation when the input was lunar. */
  solarDate: string;
  /** Region used for longitude correction (서울 when not entered). */
  regionLabel: string;
  regionDefaulted: boolean;
  /** Standard time in effect at birth, e.g. "UTC+9:00". */
  standardTime: string;
  /** Daylight saving note, null when not applicable. */
  daylightSaving: string | null;
  /** Longitude correction in minutes (negative = earlier). null when birth time is unknown. */
  longitudeMinutes: number | null;
  /** Corrected true solar time, e.g. "1995-08-17 12:48". null when birth time is unknown. */
  correctedDateTime: string | null;
  /** 자시 처리 note, null when not applicable. */
  ziHour: string | null;
  /** Extra notices: duplicated DST hour, solar-term boundary within 1 minute, ... */
  notices: string[];
};

export type LuckPillar = {
  /** Age (만 나이) at which this 10-year pillar starts. */
  startAge: number;
  ganZhi: GanZhi;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
};

export type LuckCycles = {
  /** 대운수, e.g. { years: 4, months: 6 }. */
  startAge: { years: number; months: number };
  direction: "순행" | "역행";
  pillars: LuckPillar[];
  /** Index into `pillars` for the pillar covering 2027, or null if none. */
  currentIndex: number | null;
};

export type AnnualFinding = {
  id: string;
  text: string;
  /** Which pillar/char meets which annual char, e.g. "일지 午 · 세운 未 육합". */
  basis: string;
};

export type AnnualFortune = {
  year: number;
  ganZhi: GanZhi;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  summary: string;
  findings: AnnualFinding[];
};

export type ThemeReading = {
  theme: Theme;
  /** At least one paragraph. */
  paragraphs: string[];
  /** Short evidence tags, e.g. "세운 천간 겁재". */
  basis: string[];
};

export type MonthlyFortune = {
  ganZhi: GanZhi;
  /** Month branch label, e.g. "寅월". */
  label: string;
  /** Solar-term start, e.g. "2027-02-04 11:46". */
  startsAt: string;
  /** Next solar-term start (exclusive). */
  endsAt: string;
  tenGod: TenGod;
  text: string;
};

export type ZodiacInfo = {
  branch: Branch;
  animal: string;
  /** 2027 삼재 단계, null when not in 삼재. */
  samjae: SamjaePhase | null;
  text: string;
};

export type FortuneResult = {
  subject: { type: FortuneSubject; name: string };
  natal: NatalChart;
  correction: TimeCorrection;
  luck: LuckCycles;
  annual: AnnualFortune;
  themes: ThemeReading[];
  months: MonthlyFortune[];
  zodiac: ZodiacInfo;
};

/**
 * - saved: 본인 결과가 저장됨
 * - failed: 본인 결과 저장 실패(결과는 보여 준다)
 * - not-stored: 지인 결과라 저장하지 않음
 */
export type SaveStatus = "saved" | "failed" | "not-stored";

export type FortuneResultState =
  | { status: "calculating" }
  | { status: "calc-failed"; reason: string }
  | { status: "ready"; result: FortuneResult; save: SaveStatus };

// ---------------------------------------------------------------------------
// History (본인 결과만 저장되므로 기록은 본인 결과로만 구성된다)
// ---------------------------------------------------------------------------

export type FortuneHistoryItem = {
  id: string;
  name: string;
  /** e.g. "1995.08.17 양력 · 13:20 · 여". 시간 모름이면 "시간 모름". */
  birthSummary: string;
  year: number;
  ganZhi: GanZhi;
  zodiacAnimal: string;
  /** One-line headline of the annual reading. */
  headline: string;
  /** YYYY-MM-DD the result was viewed or saved. */
  viewedAt: string;
};
