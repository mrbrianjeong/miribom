// 사주 엔진의 공개 입력·출력 타입. 화면은 이 파일(또는 lib/saju/index.ts)의 타입만 쓰면 된다.

import type { Province } from "./birthplace";
import type { JeolName } from "./calendar/solar-terms";
import type { Fragment } from "./content/fragment";
import type { Branch, Element, GanZhi, HiddenStemRole, LifeStage, Stem, TenGod, YinYang } from "./knowledge/core";
import type { BranchRelationKind, StemRelationKind } from "./knowledge/relations";
import type { Shinsal } from "./knowledge/shinsal";
import type { Gender, PillarPosition, TenGodGroup, Theme } from "./knowledge/themes";
import type { SamjaePhase } from "./knowledge/zodiac";

// ─── 입력 ────────────────────────────────────────────────────────────────

export type CalendarDate = { year: number; month: number; day: number };

/**
 * 운세 계산 입력. 이름은 계산에 쓰지 않으므로 받지 않는다.
 * 시각은 출생 당시 한국 법정시(그때 시계가 가리키던 시각)로 받는다.
 */
export type BirthInput = {
  calendar: "solar" | "lunar";
  year: number;
  month: number;
  day: number;
  /** 음력일 때 윤달 여부. 양력이면 무시한다. */
  isLeapMonth?: boolean;
  /** 태어난 시간을 모르면 null. */
  time: { hour: number; minute: number } | null;
  /** 대운 방향 계산에만 쓴다. */
  gender: Gender;
  /** 국내 17개 시·도. 선택하지 않거나 해외 출생이면 null(서울 기준). */
  birthplace: Province | null;
};

export type SajuOptions = {
  /** 입력 상한("오늘")을 정한다. 기본값은 실행 시점의 한국 날짜. 테스트에서 고정한다. */
  today?: CalendarDate;
  /**
   * 개발용: 사람이 승인하지 않은 ai_reviewed 문장 조각도 풀이에 쓴다.
   * 기본값 false. 운영 화면에서는 켜지 않는다(docs/decisions/interpretation-content.md).
   */
  allowAiReviewed?: boolean;
};

export type SajuInputErrorCode =
  | "invalid_date" // 양력에 없는 날짜, 숫자가 아닌 값
  | "out_of_range" // 1920-01-01 이전 또는 오늘 이후
  | "invalid_lunar_day" // 음력 달에 없는 날(예: 작은달의 30일)
  | "leap_month_absent" // 그해에 윤달이 없거나 다른 달이 윤달
  | "invalid_time" // 0–23시, 0–59분 밖
  | "nonexistent_time"; // 서머타임·표준시 변경으로 건너뛴 시각

export type SajuInputError = { code: SajuInputErrorCode; message: string };

export type SajuResult = { ok: true; value: SajuReport } | { ok: false; error: SajuInputError };

// ─── 출생 시각 보정 ─────────────────────────────────────────────────────

export type LocalTime = { year: number; month: number; day: number; hour: number; minute: number };

export type BirthCorrection = {
  /** 양력 출생일(음력 입력이면 변환 결과). */
  solarDate: CalendarDate;
  /** 음력으로 입력했을 때 원래 입력. */
  lunarInput: { year: number; month: number; day: number; isLeapMonth: boolean } | null;
  timeKnown: boolean;
  /** 입력한 법정시(시간 모름이면 null). */
  legalTime: { hour: number; minute: number } | null;
  /** 당시 표준시 오프셋(분). 540 = UTC+9, 510 = UTC+8:30. */
  standardOffsetMinutes: number;
  /** 서머타임 보정(분). 서머타임이면 -60, 아니면 0. */
  dstCorrectionMinutes: number;
  /** 서머타임 종료로 두 번 있었던 시각을 앞선 시각으로 계산했는지. */
  ambiguousTimeResolvedEarlier: boolean;
  birthplace: Province;
  /** 출생지를 입력하지 않아 서울 기준으로 계산했는지. */
  birthplaceDefaulted: boolean;
  longitude: number;
  /** 표준시 대비 경도 보정(분). 서울·UTC+9면 -32. */
  longitudeCorrectionMinutes: number;
  /** 보정 후 지방평균태양시. 시간 모름이면 null. */
  correctedTime: LocalTime | null;
  /** 보정 후 23–24시면 "야자시", 0–1시면 "자시", 그 밖이나 시간 모름이면 null. */
  ziHour: "야자시" | "자시" | null;
  /** 연주·월주와 대운 계산에 쓴 출생 순간(UTC epoch 분). 시간 모름이면 법정시 정오. */
  instantUtcMinutes: number;
};

// ─── 원국 ────────────────────────────────────────────────────────────────

export type PillarKey = PillarPosition; // "연" | "월" | "일" | "시"

export type HiddenStemDetail = { stem: Stem; role: HiddenStemRole; days: number; tenGod: TenGod };

export type PillarDetail = {
  position: PillarKey;
  ganZhi: GanZhi;
  stem: Stem;
  branch: Branch;
  stemElement: Element;
  branchElement: Element;
  stemYinYang: YinYang;
  branchYinYang: YinYang;
  /** 일간 기준 천간 십성. 일주의 천간은 "일간"이다. */
  stemTenGod: TenGod | "일간";
  /** 일간 기준 지지(정기) 십성. */
  branchTenGod: TenGod;
  hiddenStems: HiddenStemDetail[];
  /** 일간 기준 이 지지의 십이운성. */
  lifeStage: LifeStage;
};

export type ElementCount = Record<Element, number>;

export type NatalRelation =
  | {
      kind: StemRelationKind;
      positions: [PillarKey, PillarKey];
      chars: [Stem, Stem];
      /** 천간합이 월령을 얻어 화(化)했는지. 천간충이면 null. */
      transformed: boolean | null;
      element: Element | null;
      evidence: string;
    }
  | {
      kind: BranchRelationKind;
      positions: [PillarKey, PillarKey];
      chars: [Branch, Branch];
      /** 육합이 월령을 얻어 화했는지. 다른 관계면 null. */
      transformed: boolean | null;
      element: Element | null;
      evidence: string;
    }
  | {
      kind: "삼합" | "방합";
      positions: PillarKey[];
      chars: Branch[];
      transformed: null;
      element: Element;
      evidence: string;
    };

export type ShinsalBasis = "일간" | "일지" | "연지" | "일주" | "연주" | "간지" | "지지쌍";

export type ShinsalHit = {
  shinsal: Shinsal;
  /** 신살이 걸린 자리. */
  positions: PillarKey[];
  basis: ShinsalBasis;
  evidence: string;
};

export type NatalChart = {
  pillars: { year: PillarDetail; month: PillarDetail; day: PillarDetail; hour: PillarDetail | null };
  /** 원국 글자의 오행 개수(천간 + 지지 본기 오행). 시간 모름이면 6글자 기준. */
  elements: ElementCount;
  yinYang: Record<YinYang, number>;
  relations: NatalRelation[];
  shinsal: ShinsalHit[];
  /** 출생 순간이 속한 절기 달. */
  monthJeol: { start: JeolInfo; end: JeolInfo };
};

export type JeolInfo = { name: JeolName; kst: string; estimated: boolean };

// ─── 대운·세운·월운 ─────────────────────────────────────────────────────

export type DaeunPeriod = {
  index: number;
  ganZhi: GanZhi;
  stem: Stem;
  branch: Branch;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  lifeStage: LifeStage;
  /** 만 나이 기준 시작 시점(출생 후 년·월). */
  startAge: { years: number; months: number };
  /** 시작 날짜(양력). */
  startDate: CalendarDate;
};

export type DaeunInfo = {
  direction: "순행" | "역행";
  /** 대운수: 출생부터 첫 대운까지(3일 = 1년, 나머지는 월). */
  startAge: { years: number; months: number };
  /** 계산에 쓴 절(순행이면 다음 절, 역행이면 지난 절). */
  basisJeol: JeolInfo;
  periods: DaeunPeriod[];
  /** 2027년 입춘 시점에 해당하는 대운. 첫 대운 전이면 null. */
  current2027: DaeunPeriod | null;
  /** 2027년 세운 기간(입춘–다음 입춘) 안에 새 대운이 시작되면 그 대운. */
  changesDuring2027: DaeunPeriod | null;
};

export type AnnualRelation =
  | {
      target: "stem";
      kind: StemRelationKind;
      position: PillarKey;
      natalChar: Stem;
      annualChar: Stem;
      evidence: string;
    }
  | {
      target: "branch";
      kind: BranchRelationKind;
      position: PillarKey;
      natalChar: Branch;
      annualChar: Branch;
      evidence: string;
    };

export type AnnualShinsal = {
  shinsal: "천을귀인" | "문창귀인" | "도화" | "홍염" | "역마" | "화개" | "양인" | "공망";
  basis: "일간" | "일지" | "연지" | "일주" | "연주";
  evidence: string;
};

export type AnnualFortune = {
  year: 2027;
  ganZhi: GanZhi;
  stem: Stem;
  branch: Branch;
  stemTenGod: TenGod;
  stemTenGodGroup: TenGodGroup;
  branchTenGod: TenGod;
  lifeStage: LifeStage;
  relations: AnnualRelation[];
  shinsal: AnnualShinsal[];
  period: { start: JeolInfo; end: JeolInfo };
};

export type MonthlyFortune = {
  ganZhi: GanZhi;
  stem: Stem;
  branch: Branch;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  /** 이 달을 여는 절과 다음 달을 여는 절(KST). */
  start: JeolInfo;
  end: JeolInfo;
  text: ReadingLine | null;
};

export type ZodiacInfo = {
  branch: Branch;
  animal: string;
  samjae: SamjaePhase | null;
};

// ─── 풀이 ────────────────────────────────────────────────────────────────

/** 화면에 나가는 문장 한 줄과 그 근거. */
export type ReadingLine = {
  text: string;
  fragmentKey: string;
  reviewStatus: Fragment["review"]["status"];
  /** 사람이 읽는 근거. 예: "일지 午와 세운 未의 육합" */
  evidence: string;
};

export type ThemeReading = {
  theme: Theme;
  /** 세운 천간 십성이 주로 움직이는 테마인지. */
  emphasized: boolean;
  lines: ReadingLine[];
};

export type InterpretationGate = {
  /** 이번 풀이에 쓴 문장 조각의 검수 상태 범위. */
  mode: "approved_only" | "allow_ai_reviewed";
  /** 노출 가능한 조각이 없어 비워 둔 자리의 키. 비어 있어야 출시 가능. */
  missingKeys: string[];
};

export type Reading = {
  themes: ThemeReading[];
  annualLifeStage: ReadingLine | null;
  annualShinsal: ReadingLine[];
  natalShinsal: ReadingLine[];
  zodiac: ReadingLine | null;
  samjae: ReadingLine | null;
  gate: InterpretationGate;
};

export type SajuNotice =
  | { code: "hour_unknown"; message: string }
  | { code: "birthplace_default"; message: string }
  | { code: "ambiguous_time"; message: string }
  | { code: "jeol_boundary"; message: string }
  | { code: "estimated_jeol"; message: string }
  | { code: "for_fun"; message: string };

export type SajuReport = {
  birth: BirthCorrection;
  natal: NatalChart;
  daeun: DaeunInfo;
  annual: AnnualFortune;
  monthly: MonthlyFortune[];
  zodiac: ZodiacInfo;
  reading: Reading;
  notices: SajuNotice[];
  dataSource: string;
};
