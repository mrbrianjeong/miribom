# 역법 기준 데이터 (한국천문연구원)

엔진은 실행 중에 외부 API를 부르지 않는다. 아래 원천에서 한 번 받아 정적 표로 커밋했다.

| 파일 | 원천 | 수집일 | 생성 스크립트 |
|---|---|---|---|
| `data/kasi/solar-terms-1920-2100.txt` | 한국천문연구원 "1920년-2100년 24기 입기 시각" 일괄 다운로드 (https://astro.kasi.re.kr/kor/almanac/solarTerms/download) | 2026-12-17 | 원본 그대로 |
| `lib/saju/calendar/data/solar-terms.ts` | 위 파일의 12절(입춘·경칩·…·소한) | 2026-12-17 | `bun scripts/kasi/build-solar-terms.ts` |
| `lib/saju/calendar/data/lunar-months.ts`, `kasi-iljin-samples.ts` | 공공데이터포털 15012679 한국천문연구원 음양력 정보 `getLunCalInfo`(양력 1919-12-01–2030-12-31, 월 단위 조회) | 2026-12-17 | `bun --env-file=.env.local scripts/kasi/fetch-lunar.ts <캐시폴더>` 후 `bun scripts/kasi/build-lunar.ts <캐시폴더>` |
| `lib/saju/calendar/data/korea-timezone.ts` | IANA tzdata `Asia/Seoul`(2025c, Node ICU) | 2026-12-17 | `node --experimental-strip-types scripts/build-korea-timezone.ts` |

주의할 점:

- 24기 표는 모든 시각이 현재 KST(UTC+9) 고정이고 과거 표준시·서머타임을 반영하지 않는다. 엔진은 이를 UTC 순간으로 바꿔 출생 순간(UTC)과 비교한다. "24시 0분" 표기는 다음 날 0시로 정규화했다.
- `getLunCalInfo` 수집분 40,574일의 KASI 일진(`lunIljin`)은 율리우스적일 산술 `(JD + 49) mod 60`과 모두 일치했다.
- 1919년 대설은 표 범위 밖이라 1920년 대설에서 평균 회귀년을 빼 추정한다(`lib/saju/calendar/solar-terms.ts`). 1920-01-01–01-06 출생자의 역행 대운수에만 쓰인다.
- 2027년 이후 값은 KASI가 "공식 발표 자료 아님"으로 표시한다. 2027년 역서가 나오면 다시 받아 비교한다.
