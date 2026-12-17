// 독립 참조 구현(lunar-javascript, 6tail)과 네 기둥을 대조한다(spec "계산 정확성").
// lunar-javascript는 중국 기준(UTC+8) 절기 계산을 쓰므로 연주·월주는 같은 순간을 UTC+8 시각으로,
// 일주·시주는 이 엔진이 보정한 지방평균태양시를 그대로 넣는다(야자시 = lunar 流派2).
import { Solar } from "lunar-javascript";
import { describe, expect, it } from "vitest";

import { JEOLS } from "./calendar/solar-terms";
import { koreanOffsetAt } from "./calendar/legal-time";
import { PROVINCES } from "./birthplace";
import { calculateSaju } from "./index";

const SAMPLES = 10_000;

function wall(utcMinutes: number) {
  const d = new Date(utcMinutes * 60_000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes() };
}

function minutesToNearestKasiJeol(utc: number): number {
  return Math.min(...JEOLS.map((j) => Math.abs(j.utcMinutes - utc)));
}

describe("참조 구현 대조", () => {
  it(`1950–2030년 무작위 출생 ${SAMPLES.toLocaleString()}건의 네 기둥이 lunar-javascript와 일치한다(불일치는 절입 ±2분 안에서만 허용)`, () => {
    let seed = 20270101;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const from = Date.UTC(1950, 0, 1) / 60_000;
    const to = Date.UTC(2030, 0, 1) / 60_000;
    const unexplained: string[] = [];
    let explained = 0;
    let compared = 0;

    while (compared < SAMPLES) {
      const utc = from + Math.floor(rand() * (to - from));
      const local = wall(utc + koreanOffsetAt(utc));
      const birthplace = PROVINCES[Math.floor(rand() * PROVINCES.length)];
      const r = calculateSaju(
        { calendar: "solar", ...local, time: { hour: local.hour, minute: local.minute }, gender: "남", birthplace },
        { today: { year: 2030, month: 12, day: 31 } },
      );
      if (!r.ok) throw new Error(`${JSON.stringify(local)}: ${r.error.code}`);
      // 서머타임 종료로 두 번 있었던 시각은 앞선 순간으로 계산하므로 같은 순간이 아니다.
      if (r.value.birth.instantUtcMinutes !== utc) continue;
      compared += 1;

      const p = r.value.natal.pillars;
      const cn = wall(utc + 480);
      const ecYM = Solar.fromYmdHms(cn.year, cn.month, cn.day, cn.hour, cn.minute, 0).getLunar().getEightChar();
      const lmt = r.value.birth.correctedTime!;
      const ecDH = Solar.fromYmdHms(lmt.year, lmt.month, lmt.day, lmt.hour, lmt.minute, 0).getLunar().getEightChar();
      ecDH.setSect(2);

      const ours = [p.year.ganZhi, p.month.ganZhi, p.day.ganZhi, p.hour!.ganZhi].join(" ");
      const theirs = [ecYM.getYear(), ecYM.getMonth(), ecDH.getDay(), ecDH.getTime()].join(" ");
      if (ours === theirs) continue;
      if (minutesToNearestKasiJeol(utc) <= 2 && p.day.ganZhi === ecDH.getDay() && p.hour!.ganZhi === ecDH.getTime()) {
        explained += 1; // KASI 표와 lunar 자체 절기 계산의 분 단위 차이
        continue;
      }
      unexplained.push(`${JSON.stringify(local)} ${birthplace}: ours ${ours} / lunar ${theirs}`);
    }
    expect(unexplained).toEqual([]);
    expect(explained).toBeLessThanOrEqual(5);
  }, 300_000);
});
