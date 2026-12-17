import { BIRTH_REGIONS, type BirthRegion, type CalendarType, type FortuneInput, type FortuneSubject, type Gender } from "./types";

export const MIN_BIRTH_DATE = "1920-01-01";
export const NAME_MAX_LENGTH = 20;

/** Raw form state. Empty strings mean "not filled yet". */
export type FortuneInputDraft = {
  subject: FortuneSubject;
  name: string;
  calendar: CalendarType;
  birthDate: string;
  isLeapMonth: boolean;
  birthTime: string;
  birthTimeUnknown: boolean;
  gender: Gender | "";
  birthRegion: BirthRegion | "";
};

export type FortuneInputErrors = Partial<Record<"name" | "birthDate" | "birthTime" | "gender", string>>;

/**
 * Calendar checks the screen cannot do on its own (lunar month/day existence,
 * DST gaps). The engine plugs these in; each returns an error message or null.
 */
export type CalendarChecks = {
  lunarDate?: (birthDate: string, isLeapMonth: boolean) => string | null;
  wallClockTime?: (solarOrLunarDate: string, time: string, calendar: CalendarType) => string | null;
};

export type ValidationResult =
  | { ok: true; input: FortuneInput }
  | { ok: false; errors: FortuneInputErrors };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isRealSolarDate(value: string): boolean {
  const m = DATE_PATTERN.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function isPlausibleLunarDate(value: string): boolean {
  const m = DATE_PATTERN.exec(value);
  if (!m) return false;
  const [mo, d] = [Number(m[2]), Number(m[3])];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 30;
}

function validateBirthDate(draft: FortuneInputDraft, today: string, checks: CalendarChecks): string | null {
  const value = draft.birthDate;
  if (!value) return "생년월일을 입력해 주세요.";
  if (draft.calendar === "solar" ? !isRealSolarDate(value) : !isPlausibleLunarDate(value)) {
    return "존재하지 않는 날짜예요. 다시 확인해 주세요.";
  }
  // Lexicographic compare is safe for zero-padded YYYY-MM-DD.
  if (value < MIN_BIRTH_DATE) return "1920년 1월 1일 이후 날짜만 볼 수 있어요.";
  if (value > today) return "오늘 이후 날짜는 입력할 수 없어요.";
  if (draft.calendar === "lunar") {
    return checks.lunarDate?.(value, draft.isLeapMonth) ?? null;
  }
  return null;
}

export function validateFortuneInput(
  draft: FortuneInputDraft,
  today: string,
  checks: CalendarChecks = {},
): ValidationResult {
  const errors: FortuneInputErrors = {};

  const name = draft.name.trim();
  if (!name) errors.name = "이름을 입력해 주세요.";
  else if (name.length > NAME_MAX_LENGTH) errors.name = `이름은 ${NAME_MAX_LENGTH}자까지 입력할 수 있어요.`;

  const dateError = validateBirthDate(draft, today, checks);
  if (dateError) errors.birthDate = dateError;

  if (!draft.birthTimeUnknown) {
    if (!TIME_PATTERN.test(draft.birthTime)) {
      errors.birthTime = "태어난 시간을 입력하거나 '모름'을 선택해 주세요.";
    } else if (!dateError) {
      const timeError = checks.wallClockTime?.(draft.birthDate, draft.birthTime, draft.calendar) ?? null;
      if (timeError) errors.birthTime = timeError;
    }
  }

  if (draft.gender !== "남" && draft.gender !== "여") errors.gender = "성별을 선택해 주세요.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    input: {
      subject: draft.subject,
      name,
      calendar: draft.calendar,
      birthDate: draft.birthDate,
      isLeapMonth: draft.calendar === "lunar" && draft.isLeapMonth,
      birthTime: draft.birthTimeUnknown ? null : draft.birthTime,
      gender: draft.gender as Gender,
      birthRegion: (BIRTH_REGIONS as readonly string[]).includes(draft.birthRegion)
        ? (draft.birthRegion as BirthRegion)
        : null,
    },
  };
}
