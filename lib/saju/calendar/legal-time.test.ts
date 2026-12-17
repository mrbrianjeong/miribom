import { describe, expect, it } from "vitest";

import { resolveKoreanLegalTime } from "./legal-time";

// Expected offsets come from the 한국 법정시 연혁 (IANA Asia/Seoul, reports/사주풀이 엔진 지식 체계.md):
// UTC+9 until 1954-03-21, UTC+8:30 until 1961-08-10, then UTC+9; summer time adds 1 hour.
describe("한국 법정시 해석", () => {
  it("1961-08-10 이후 평시는 UTC+9로 해석한다", () => {
    const r = resolveKoreanLegalTime({ year: 1990, month: 3, day: 15, hour: 7, minute: 0 });
    expect(r).toMatchObject({ kind: "ok", offsetMinutes: 540, standardOffsetMinutes: 540, dst: false });
    expect(r.kind === "ok" && new Date(r.utcMinutes * 60_000).toISOString()).toBe("1990-03-14T22:00:00.000Z");
  });

  it("1954–1961년 평시는 UTC+8:30으로 해석한다", () => {
    const r = resolveKoreanLegalTime({ year: 1958, month: 1, day: 10, hour: 12, minute: 0 });
    expect(r).toMatchObject({ kind: "ok", offsetMinutes: 510, standardOffsetMinutes: 510, dst: false });
  });

  it("1955–1960년 서머타임은 UTC+9:30이다", () => {
    const r = resolveKoreanLegalTime({ year: 1957, month: 7, day: 1, hour: 12, minute: 0 });
    expect(r).toMatchObject({ kind: "ok", offsetMinutes: 570, standardOffsetMinutes: 510, dst: true });
  });

  it("1987–1988년 서머타임은 UTC+10이다", () => {
    const r = resolveKoreanLegalTime({ year: 1988, month: 7, day: 1, hour: 0, minute: 10 });
    expect(r).toMatchObject({ kind: "ok", offsetMinutes: 600, standardOffsetMinutes: 540, dst: true });
  });

  it("서머타임 시작으로 건너뛴 1987-05-10 02:30은 존재하지 않는 시각이다", () => {
    expect(resolveKoreanLegalTime({ year: 1987, month: 5, day: 10, hour: 2, minute: 30 }).kind).toBe("nonexistent");
  });

  it("서머타임 종료로 두 번 있었던 1987-10-11 02:30은 앞선 시각(서머타임)으로 계산하고 중복 사실을 남긴다", () => {
    const r = resolveKoreanLegalTime({ year: 1987, month: 10, day: 11, hour: 2, minute: 30 });
    expect(r).toMatchObject({ kind: "ok", offsetMinutes: 600, dst: true, ambiguous: true });
    expect(r.kind === "ok" && new Date(r.utcMinutes * 60_000).toISOString()).toBe("1987-10-10T16:30:00.000Z");
  });

  it("1961-08-10 00:15는 표준시 변경으로 건너뛴 시각이다", () => {
    expect(resolveKoreanLegalTime({ year: 1961, month: 8, day: 10, hour: 0, minute: 15 }).kind).toBe("nonexistent");
  });
});

describe("정적 법정시 표", () => {
  it("1912–2030년 매시 정각에서 런타임 IANA Asia/Seoul 오프셋과 같다", async () => {
    const { koreanOffsetAt } = await import("./legal-time");
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", timeZoneName: "longOffset" });
    const mismatches: string[] = [];
    for (let t = Date.UTC(1912, 0, 1); t < Date.UTC(2031, 0, 1); t += 6 * 3600_000) {
      const name = fmt.formatToParts(new Date(t)).find((p) => p.type === "timeZoneName")!.value;
      const m = /GMT\+(\d{2}):(\d{2})/.exec(name)!;
      const expected = Number(m[1]) * 60 + Number(m[2]);
      if (koreanOffsetAt(t / 60_000) !== expected) mismatches.push(new Date(t).toISOString());
    }
    expect(mismatches).toEqual([]);
  });
});
