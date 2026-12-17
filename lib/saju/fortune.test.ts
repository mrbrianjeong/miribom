import { describe, expect, it } from "vitest";

import { calculateSaju } from "./index";
import type { BirthInput, SajuReport } from "./types";

const TODAY = { today: { year: 2026, month: 12, day: 17 } };

function input(year: number, month: number, day: number, time: [number, number] | null, extra: Partial<BirthInput> = {}): BirthInput {
  return {
    calendar: "solar",
    year,
    month,
    day,
    time: time && { hour: time[0], minute: time[1] },
    gender: "여",
    birthplace: null,
    ...extra,
  };
}

function report(i: BirthInput, options: Parameters<typeof calculateSaju>[1] = TODAY): SajuReport {
  const r = calculateSaju(i, options);
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
  return r.value;
}

describe("입력 검증", () => {
  it("1920-01-01 이전과 오늘 이후의 생년월일은 이유와 함께 거절한다", () => {
    expect(calculateSaju(input(1919, 12, 31, null), TODAY)).toMatchObject({ ok: false, error: { code: "out_of_range" } });
    expect(calculateSaju(input(2026, 12, 18, null), TODAY)).toMatchObject({ ok: false, error: { code: "out_of_range" } });
    expect(calculateSaju(input(1920, 1, 1, null), TODAY).ok).toBe(true);
    expect(calculateSaju(input(2026, 12, 17, null), TODAY).ok).toBe(true);
  });

  it("양력에 없는 날짜(2023-02-29)는 거절한다", () => {
    expect(calculateSaju(input(2023, 2, 29, null), TODAY)).toMatchObject({ ok: false, error: { code: "invalid_date" } });
  });

  it("음력 작은달의 30일은 거절한다(1995년 음력 4월은 29일까지)", () => {
    const r = calculateSaju({ ...input(1995, 4, 30, null), calendar: "lunar" }, TODAY);
    expect(r).toMatchObject({ ok: false, error: { code: "invalid_lunar_day" } });
    expect(!r.ok && r.error.message).toContain("29일");
  });

  it("윤달이 없는 해의 윤달은 거절한다", () => {
    expect(calculateSaju({ ...input(2019, 3, 1, null), calendar: "lunar", isLeapMonth: true }, TODAY)).toMatchObject({
      ok: false,
      error: { code: "leap_month_absent" },
    });
  });

  it("서머타임 시작으로 없는 법정시(1987-05-10 02:30)는 다시 확인하라고 거절한다", () => {
    const r = calculateSaju(input(1987, 5, 10, [2, 30]), TODAY);
    expect(r).toMatchObject({ ok: false, error: { code: "nonexistent_time" } });
    expect(!r.ok && r.error.message).toContain("다시 확인");
  });

  it("두 번 있었던 시각(1987-10-11 02:30)은 앞선 시각으로 계산하고 보정 내역과 안내에 남긴다", () => {
    const r = report(input(1987, 10, 11, [2, 30]));
    expect(r.birth.ambiguousTimeResolvedEarlier).toBe(true);
    expect(r.birth.dstCorrectionMinutes).toBe(-60);
    expect(r.notices.map((n) => n.code)).toContain("ambiguous_time");
  });

  it("출생지를 비우면 서울 기준으로 보정하고 '출생지 미입력, 서울 기준' 안내를 붙인다", () => {
    const r = report(input(1995, 5, 10, [13, 20]));
    expect(r.birth).toMatchObject({ birthplace: "서울", birthplaceDefaulted: true, longitudeCorrectionMinutes: -32 });
    expect(r.notices.find((n) => n.code === "birthplace_default")?.message).toContain("출생지 미입력, 서울 기준");
  });

  it("절입 1분 이내 출생에는 경계 불확실 안내를 붙이고, 그보다 멀면 붙이지 않는다", () => {
    expect(report(input(1990, 3, 6, [5, 20])).notices.map((n) => n.code)).toContain("jeol_boundary");
    expect(report(input(1990, 3, 6, [5, 22])).notices.map((n) => n.code)).not.toContain("jeol_boundary");
  });

  it("모든 결과에 '재미로 보는 운세' 안내가 있다", () => {
    expect(report(input(1995, 5, 10, null)).notices.find((n) => n.code === "for_fun")?.message).toContain("재미로 보는 운세");
  });
});

describe("대운", () => {
  // 1995-05-10 13:20 乙亥년생. 입하 1995-05-06 08:30, 망종 1995-06-06 12:42 (KASI).
  it("음년생 여성은 순행하고, 다음 절(망종)까지 26일 23시간 22분이면 대운수는 8년 11개월이다", () => {
    const d = report(input(1995, 5, 10, [13, 20], { gender: "여" })).daeun;
    expect(d.direction).toBe("순행");
    expect(d.basisJeol).toMatchObject({ name: "망종", kst: "1995-06-06T12:42" });
    expect(d.startAge).toEqual({ years: 8, months: 11 });
    expect(d.periods.slice(0, 3).map((p) => p.ganZhi)).toEqual(["壬午", "癸未", "甲申"]);
    expect(d.periods[0].startDate).toEqual({ year: 2004, month: 4, day: 10 });
    expect(d.current2027?.ganZhi).toBe("甲申");
    expect(d.changesDuring2027).toBeNull();
  });

  it("음년생 남성은 역행하고, 지난 절(입하)부터 4일 4시간 50분이면 대운수는 1년 4개월이다", () => {
    const d = report(input(1995, 5, 10, [13, 20], { gender: "남" })).daeun;
    expect(d.direction).toBe("역행");
    expect(d.basisJeol).toMatchObject({ name: "입하", kst: "1995-05-06T08:30" });
    expect(d.startAge).toEqual({ years: 1, months: 4 });
    expect(d.periods.slice(0, 4).map((p) => p.ganZhi)).toEqual(["庚辰", "己卯", "戊寅", "丁丑"]);
    expect(d.current2027?.ganZhi).toBe("丁丑");
  });
});

describe("2027 세운과 월운", () => {
  it("2027년 세운은 丁未이고 기간은 2027 입춘부터 2028 입춘까지다", () => {
    const a = report(input(1995, 5, 10, [13, 20])).annual;
    expect(a.ganZhi).toBe("丁未");
    expect(a.period.start.kst).toBe("2027-02-04T10:46");
    expect(a.period.end.kst).toBe("2028-02-04T16:31");
  });

  it("월운은 壬寅부터 癸丑까지 12개월이고 각 달은 해당 절입 시각에 시작한다", () => {
    const m = report(input(1995, 5, 10, [13, 20])).monthly;
    expect(m.map((x) => x.ganZhi)).toEqual(["壬寅", "癸卯", "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑"]);
    expect(m.map((x) => x.start.kst)).toEqual([
      "2027-02-04T10:46", "2027-03-06T04:40", "2027-04-05T09:17", "2027-05-06T02:25",
      "2027-06-06T06:26", "2027-07-07T16:37", "2027-08-08T02:27", "2027-09-08T05:28", "2027-10-08T21:17",
      "2027-11-08T00:39", "2027-12-07T17:38", "2028-01-06T04:55",
    ]);
    expect(m[1].start.name).toBe("경칩");
    expect(m[11].end.kst).toBe("2028-02-04T16:31");
  });

  it("세운 판정은 어느 기둥의 어느 글자와 어떤 관계인지 근거를 단다(일지 午와 세운 未의 육합)", () => {
    // 1990-03-06 05:20: 庚午 己卯 庚午 戊寅
    const a = report(input(1990, 3, 6, [5, 20])).annual;
    expect(a.relations).toContainEqual(
      expect.objectContaining({ target: "branch", kind: "육합", position: "일", natalChar: "午", annualChar: "未", evidence: "일지 午와 세운 未의 육합" }),
    );
    // 월지 卯와 未는 亥卯未 삼합의 왕지 포함 반합이다.
    expect(a.relations).toContainEqual(expect.objectContaining({ kind: "삼합", position: "월", natalChar: "卯" }));
    expect(a.stemTenGod).toBe("정관"); // 庚 일간에게 丁은 정관
  });
});

describe("원국 상세", () => {
  // 1990-03-06 05:20 서울: 庚午 己卯 庚午 戊寅
  const r = report(input(1990, 3, 6, [5, 20]));

  it("각 기둥에 오행, 음양, 십성, 지장간, 십이운성이 있다", () => {
    const day = r.natal.pillars.day;
    expect(day).toMatchObject({ stem: "庚", branch: "午", stemElement: "금", branchElement: "화", stemTenGod: "일간", branchTenGod: "정관", lifeStage: "목욕" });
    expect(day.hiddenStems.map((h) => `${h.stem}${h.days}${h.tenGod}`)).toEqual(["丙10편관", "己9정인", "丁11정관"]);
    expect(r.natal.pillars.month).toMatchObject({ stemTenGod: "정인", branchTenGod: "정재", lifeStage: "태" });
    expect(r.natal.elements).toEqual({ 목: 2, 화: 2, 토: 2, 금: 2, 수: 0 });
  });

  it("원국 안의 합충형파해를 자리와 함께 찾는다", () => {
    const rel = r.natal.relations.map((x) => `${x.kind}:${x.positions.join("")}`);
    expect(rel).toEqual(expect.arrayContaining(["파:연월", "형:연일", "파:월일", "삼합:연시", "삼합:일시"]));
    expect(rel).toHaveLength(5);
  });

  it("신살은 일지·연지 기준을 모두 보고 어느 기준인지 근거에 적는다", () => {
    expect(r.natal.shinsal).toEqual([
      expect.objectContaining({ shinsal: "도화", basis: "일지", positions: ["월"] }),
      expect.objectContaining({ shinsal: "도화", basis: "연지", positions: ["월"] }),
    ]);
  });
});

describe("띠와 삼재", () => {
  it("띠는 입춘 기준 연지다(1995-02-03은 갑술년 개띠, 입춘 뒤 02-05는 을해년 돼지띠)", () => {
    expect(report(input(1995, 2, 3, null)).zodiac).toMatchObject({ branch: "戌", animal: "개" });
    expect(report(input(1995, 2, 5, null)).zodiac).toMatchObject({ branch: "亥", animal: "돼지" });
  });

  it("2027년 날삼재는 돼지·토끼·양띠이고 다른 띠는 삼재가 아니다", () => {
    expect(report(input(1995, 6, 1, null)).zodiac.samjae).toBe("날삼재"); // 亥
    expect(report(input(1999, 6, 1, null)).zodiac.samjae).toBe("날삼재"); // 卯
    expect(report(input(2003, 6, 1, null)).zodiac.samjae).toBe("날삼재"); // 未
    expect(report(input(2000, 6, 1, null)).zodiac.samjae).toBeNull(); // 辰
    expect(report(input(2001, 6, 1, null)).zodiac.samjae).toBeNull(); // 巳
  });
});
