# 한국 공공 역법 데이터 소스 (사주팔자 계산용): 음양력·60갑자·24절기 입절 시각

조사 기준일: 2026-12-17. 제품 규칙 참고: `PRODUCT.md` 38행 "기초 역법 데이터(음력, 간지, 24절기)는 공공 데이터에서 받는다." 34행 "사주팔자(간지, 24절기 경계, 시주)는 정해진 역법 규칙으로 계산한다."

## 1. KASI 오픈 API (공공데이터포털): 오퍼레이션, 필드, 범위, 트래픽, 라이선스

### Takeaway
KASI `LrsrCldInfoService`(음양력 정보)는 양력 1391-02-05부터 2050-12-31까지 날짜별 음력과 연·월·일 간지(`lunSecha`/`lunWolgeon`/`lunIljin`)를 준다. `SpcdeInfoService/get24DivisionsInfo`(특일 정보, 24절기)는 응답에 `kst`(HHMM, 분 단위 입절 시각)와 `sunLongitude`를 담는다. 두 서비스 모두 무료이고 data.go.kr에 "이용허락범위 제한 없음"으로 등록되어 있다.

### Cited Findings
**음양력 정보 (data.go.kr 15012679, `LrsrCldInfoService`)**
- 제공: 한국천문연구원 천문전산융합센터. REST, XML 출력, 무료. 등록 2016-01-06, 최종 수정 2022-10-29. 이용허락범위는 "이용허락범위 제한 없음"이다. — [data.go.kr 음양력 정보](https://www.data.go.kr/data/15012679/openapi.do)
- 오퍼레이션은 네 가지다. (1) 음력일정보 조회 `getLunCalInfo`: 입력 solYear, solMonth, solDay(선택). (2) 특정 음력일 정보 조회 `getSpcifyLunCalInfo`: 입력 lunMonth, fromSolYear, toSolYear, leapMonth, lunDay. (3) 율리우스적일 정보 조회 `getJulDayInfo`: 입력 solJd. (4) 양력일정보 조회 `getSolCalInfo`: 입력 lunYear, lunMonth, lunDay. 오퍼레이션 영문명은 Python 래퍼 문서와 개발자 자료 기준이다. — [data.go.kr](https://www.data.go.kr/data/15012679/openapi.do), [kasi 파이썬 래퍼 문서](https://kasi.readthedocs.io/en/latest/_modules/kasi/LrsrCldInfoService.html)
- 응답 필드: `lunIljin`(일진, 일간지), `lunSecha`(세차, 연간지), `lunWolgeon`(월건, 월간지), `lunYear`, `lunMonth`, `lunDay`, `lunNday`(음력 달의 일수), `lunLeapmonth`(평/윤), `solYear`, `solMonth`, `solDay`, `solWeek`, `solLeapyear`, `solJd`(율리우스적일). — [data.go.kr](https://www.data.go.kr/data/15012679/openapi.do)
- 엔드포인트: `http://apis.data.go.kr/B090041/openapi/service/LrsrCldInfoService`. `getLunCalInfo`의 입력 범위는 1391-02-05~2050-12-31이다. 다른 오퍼레이션 문서에는 "1391년 1월 1일 ∼ 2050년 11월 18일"(음력 기준)로 적혀 있다. 1582-09-19부터는 그레고리력 기준이다. — [kasi readthedocs](https://kasi.readthedocs.io/en/latest/_modules/kasi/LrsrCldInfoService.html)
- 이 API로 1391~2050 전체(241,017일, 음력 달 8,162개)를 받아 정적 음력 달 표로 만든 MIT 라이브러리가 있다. 음력 범위는 1391-01-01~2050-11-18, 양력 범위는 1391-02-05~2050-12-31이다. 1582-10-15 이전은 율리우스력이다. — [urstory/manseryeok-js](https://github.com/urstory/manseryeok-js)
- 웹 화면(astro.kasi.re.kr 음양력 변환)은 API보다 범위가 넓어 "-59년 02월 13일 ~ 2050년 12월 31일"까지 되고, 날짜만 보여 준다. — [KASI 음양력 변환](https://astro.kasi.re.kr/life/pageView/8)
- 위키백과 토론에 따르면 이 범위에서 현재까지는 실측치, 이후 2050년까지는 예측치다. 이 출처는 2차 자료다. — [위키백과 틀토론:음력](https://ko.wikipedia.org/wiki/%ED%8B%80%ED%86%A0%EB%A1%A0:%EC%9D%8C%EB%A0%A5)

**특일 정보 (data.go.kr 15012690, `SpcdeInfoService`)**
- Base: `https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService`. 오퍼레이션은 기념일, 공휴일, 국경일, 24절기, 잡절 다섯 가지이고 입력은 solYear, solMonth다. XML, 무료, "이용허락범위 제한 없음". — [data.go.kr 특일 정보](https://www.data.go.kr/data/15012690/openapi.do)
- 24절기 오퍼레이션의 실제 이름은 `get24DivisionsInfo`다. 질문에 나온 `getDivisions24`라는 이름은 확인되지 않았다. — [Daum 카페 예제(2015 데이터)](https://m.cafe.daum.net/habcham/8kmV/44?listURI=%2Fhabcham%2F8kmV)
- 실제 응답 예: `{"dateKind":"03","dateName":"소한","isHoliday":"N","kst":"0120 ","locdate":20150106,"seq":1,"sunLongitude":285}`. 응답에 `kst`(HHMM 문자열, 뒤에 공백이 붙음)와 `sunLongitude`(도)가 들어 있으므로 **분 단위 입절 시각을 준다**. — [Daum 카페 예제](https://m.cafe.daum.net/habcham/8kmV/44?listURI=%2Fhabcham%2F8kmV)
  - 상충: data.go.kr 상세 페이지의 출력 명세표에는 24절기 응답에 kst와 sunLongitude가 없고, 잡절 출력에만 있다. 실제 응답과 명세가 다른 것으로 보인다. 직접 호출해 확인해야 한다. — [data.go.kr 특일 정보](https://www.data.go.kr/data/15012690/openapi.do)
  - 파싱 주의: KASI JSON에서는 뒤에 공백이 붙은 값(`"0646  "`)이 문자열로 오고, 공백 없는 값(locdate 등)은 숫자로 온다. — [TodayWeather 관련 PR(출몰시각 API 사례)](https://github.com/wjxor/deungdae/pull/31)
- 조회 가능 연도: 개발자 프로젝트에 "API는 1920~2028년만 제공합니다"라는 기록이 있다. 1954~1961년(UTC+8:30 시기)의 시각을 어떤 기준으로 표기했는지는 확인하지 못했다고 적혀 있다. 공식 문서로는 확인되지 않았다. — [ryusuye0n/manseryeok issue #7](https://github.com/ryusuye0n/manseryeok/issues/7), [PR #8](https://github.com/ryusuye0n/manseryeok/pull/8)
- manseryeok-js도 1920~2028년은 "KASI 특일 정보 발표값"을 쓰고, 나머지 연도는 태양 황경 15° 배수 시점을 천문 계산으로 구했다고 밝힌다. — [urstory/manseryeok-js](https://github.com/urstory/manseryeok-js)

**트래픽, 계정, 라이선스 일반**
- data.go.kr 개발계정은 보통 자동승인이고 일일 10,000건이다. 운영계정은 활용사례를 등록하고 신청하면 트래픽을 늘릴 수 있다(권장 100,000건). 한도 초기화 시점은 정확히 예측하기 어렵다. — [금융위 공공데이터 FAQ](https://fsc.go.kr/in060501), [data.go.kr 검색서비스 API 페이지 예](https://www.data.go.kr/data/15112888/openapi.do)
- 하루 10,000건 한도로 약 82,000일을 받는 데 약 9일이 걸린 사례가 있다. CalendarApi는 여러 차례 실행에 걸쳐 1391~2050 전체를 채운다. — [veryfaraway/korean-lunar-calendar-data](https://github.com/veryfaraway/korean-lunar-calendar-data), [taetae98coding/CalendarApi](https://github.com/taetae98coding/CalendarApi)
- data.go.kr 이용허락범위 유형: 제1유형 출처표시, 제2유형 출처표시+상업적 이용 금지, 제3유형 출처표시+변경 금지, 제4유형 출처표시+상업적 이용 금지+변경 금지. "제한 없음" 표기도 있다. 공식 정책: https://www.data.go.kr/ugs/selectPortalPolicyView.do — [금융위 FAQ](https://fsc.go.kr/in060501)
- 출몰시각(해·달 출몰) API도 같은 KASI 계열로 data.go.kr에서 제공된다. 사주 계산에는 직접 필요하지 않다. 진태양시 보정에 쓴다면 균시차·경도 계산과 함께 고려할 수 있다. — [deungdae PR #31](https://github.com/wjxor/deungdae/pull/31)

### Inferences
- "이용허락범위 제한 없음"은 공공데이터법상 상업적 이용을 포함한 자유 이용으로 해석하는 것이 일반적이다. 그래도 출처 표기("한국천문연구원, 공공데이터포털")는 해 두는 것이 안전하다. 이 서비스는 무료이고 상업 서비스가 아니므로 라이선스 리스크는 낮다.
- 사주 4주 중 연·월주는 음력 간지(`lunSecha`, `lunWolgeon`)를 그대로 쓰면 안 된다. KASI의 세차·월건은 음력 월 기준이다(설날에 해가, 음력 초하루에 달이 바뀜). 사주는 입춘 기준으로 해가, 절입 기준으로 달이 바뀌므로 연·월주는 절입 시각으로 따로 계산해야 한다. manseryeok-js도 고정일 방식 때문에 1900~2050년에 월주 884일, 연주 107일이 어긋났다고 기록한다. 일주는 `lunIljin`을 그대로 쓸 수 있다. 다만 자시(23시) 처리 규칙은 별도로 정해야 한다.

### Gaps
- data.go.kr 상세 페이지에서 API별 개발계정 트래픽 수치를 직접 확인하지 못했다. 일반 기준은 10,000건이다.
- `get24DivisionsInfo`의 공식 조회 연도 범위(1920~?)와, 1954~1961·서머타임 시기를 어떤 기준으로 표기했는지는 1차 문서로 확인하지 못했다. 직접 호출해 검증해야 한다.

## 2. KASI 역서·월력요항·만세력 다운로드 데이터, 과거 연도 절입 시각

### Takeaway
과거 연도 절입 시각은 공개되어 있다. KASI 코스모스 허브의 **"1920년-2100년 24기 입기 시각"** 일괄 다운로드가 분 단위 정적 표를 제공한다. 사주 앱의 1950~2030 범위를 모두 덮으며, 빌드 타임 정적 테이블의 1차 소스로 가장 적합하다. 다만 모든 시각은 "현재 KST(UTC+9)" 기준이다. 과거의 표준자오선 변경과 서머타임은 반영되어 있지 않다.

### Cited Findings
- 다운로드 URL: `https://astro.kasi.re.kr/kor/almanac/solarTerms/download`. 제목은 "[ 1920년-2100년 24기 입기 시각 ]"이다. 열은 `구분, 년도, 월, 일, 시, 분`이고 구분 1=입춘 … 22=동지, 23=소한, 24=대한이다. 첫 행은 `23, 1920, 1, 6, 23, 41`(1920-01-06 23:41 소한)이다. 파일 크기는 약 107KB다. — [KASI 24기 입기 시각 다운로드](https://astro.kasi.re.kr/kor/almanac/solarTerms/download)
- 같은 페이지의 주석 원문 요지:
  - "반올림 결과 날짜가 바뀌는 경우 날짜 변동 없이 24시 0분으로 표기"
  - "최신의 이론, 모델, 상수를 사용하여 계산"
  - "지구 자전 속도는 예측할 수 없기 때문에, 미래로 갈수록 수 초에서 수분까지 달라질 수 있습니다"
  - "현재(2026년 9월 1일) KST(=UTC+9h) 기준이며, 과거 표준자오선 변경이나 써머타임은 고려하지 않음"
  - 출처: [KASI 다운로드](https://astro.kasi.re.kr/kor/almanac/solarTerms/download)
- 샘플(1988): 입춘 `1, 1988, 2, 4, 23, 43`, 동지 `22, 1988, 12, 22, 0, 28`. — [KASI 다운로드](https://astro.kasi.re.kr/kor/almanac/solarTerms/download)
- 달력자료(월력요항) 페이지 `https://astro.kasi.re.kr/kor/life/post/calendarData?year=YYYY`는 2021~2028년 연도별로 음력(대소, 월건, 일진), 24절기(월·일·시·분), 명절, 잡절, 공휴일을 제공하고 연도별 txt로 내려받을 수 있다. 2028년 자료에는 "이 자료는 공식 발표 자료가 아닙니다"라는 표시가 있다. 예: 2028 입춘은 2월 4일 16시 31분, 2027 소한은 1월 5일 23시 10분이다. 푸터는 "All Rights Reserved"이고 페이지에 공공누리 표기는 없다. — [KASI 달력자료](https://astro.kasi.re.kr/kor/life/post/calendarData), [2027](https://astro.kasi.re.kr/life/post/calendarData?year=2027)
- 역서 PDF는 KASI 발행물 → 역서 메뉴에서 받는다. 2019년판 이후가 다운로드·바로보기로 제공되고 최신은 2026년 역서(2025-11-03)다. 2027년 역서는 검색 시점에 색인에서 확인되지 않았다. — [KASI 역서](https://www.kasi.re.kr/kor/publication/post/publication?clsf_cd=pub005)
- 천문력(연간 천문종합정보지)은 공공누리 제1유형이다. 출처를 표시하면 상업적 이용이 허용되지만, 달력 페이지의 천문정보만 쓸 수 있고 "천문력" 명칭으로 통째로 쓰는 것과 사진 사용은 제외된다. — [KASI 2026 천문력 공지](https://www.kasi.re.kr/kor/publication/post/notice/32174)
- 과거 월력요항 보도자료(예: 2000년)에는 "24절기와 잡절" 표가 있고 일광절약시간을 적용하지 않았다는 주석이 있다. — [KASI 보도자료 2000](https://www.kasi.re.kr/publication/post/newsMaterial/2008)
- 1920년 이전은 천문기록관의 고역서(예: 1830년)에서 24절기 날짜·시간을 볼 수 있다. — [KASI 천문기록관](https://astro.kasi.re.kr/almanac/pageView/27)
- data.go.kr 파일데이터 "한국천문연구원_천문우주지식정보"(2810264): XLSX, 해달출몰, 태양고도, 기초천문, 고역서, 천문현상(달력), 월력요항을 담는다. "이용허락범위 제한 없음", 무료, 최종 수정 2023-11-15. 실제 데이터는 astro.kasi.re.kr로 링크된다. 24절기 시각이 포함되는지는 페이지에서 확인되지 않았다. — [data.go.kr 2810264](https://www.data.go.kr/data/2810264/fileData.do)
- KASI 홈페이지 저작권정책: KASI가 저작재산권 전부를 보유한 자료는 공공누리 제1유형(출처표시) 표시가 있으면 자유롭게 이용할 수 있다. 공공누리 표시가 없는 자료는 사전 협의가 필요하다. 제1유형은 상업적 이용과 변경을 허용한다. — [KASI 저작권정책](https://www.kasi.re.kr/kor/pageView/134), [공공누리 이용안내](https://www.kogl.or.kr/info/userGuide.do)

### Inferences
- 일괄 다운로드 페이지와 달력자료 페이지에서는 공공누리 표기를 확인하지 못했다. KASI 정책을 엄격히 적용하면 "표시가 없는 자료는 사전 협의" 대상일 수 있다. 같은 계열 데이터가 data.go.kr에서 "제한 없음"으로 개방되어 있고(API, 파일데이터), 절입 시각은 천문 사실이라 저작물성이 약하다. 그래도 사용 전에 KASI 담당자(천문전산융합센터 042-865-2188, data.go.kr 표기)에게 이용 범위를 메일로 확인해 두기를 권한다.
- 출생 시각 처리: KASI 표는 UTC+9 고정이다. 1954-03-21~1961-08-09의 UTC+8:30 시기와 1948~1960, 1987~1988 서머타임 시기에 태어난 사람은 출생 시각(당시 법정 시계)을 UTC로 바꾼 뒤 비교해야 한다. 이 시기의 정확한 경계 날짜는 본 조사 범위 밖이므로 IANA `Asia/Seoul` tzdata 기준으로 검증해야 한다. manseryeok-js는 이를 `'korea-legal'` 옵션(IANA Asia/Seoul)으로 처리한다. — [urstory/manseryeok-js](https://github.com/urstory/manseryeok-js)
- "24시 0분" 표기는 다음 날 00:00으로 정규화해야 한다. 분 단위로 반올림된 값이므로 절입 ±1분 안의 출생은 경계 불확실 구간으로 표시하는 것이 좋다(manseryeok-js의 `nearBoundary`와 같은 방식).

### Gaps
- 일괄 다운로드 파일의 마지막 행(2100년)과 전체 행 수는 직접 확인하지 못했다. 조회 결과가 2085년에서 잘렸다.
- 2027년 역서 발행 여부는 확인하지 못했다.
- 달력자료 txt와 일괄 다운로드 파일에 적용되는 공식 라이선스 문구는 찾지 못했다.

## 3. 천문 계산(태양 시황경 15° 배수)으로 절기를 구하는 대안: 정확도와 제품 규칙 충돌 여부

### Takeaway
Meeus *Astronomical Algorithms*의 VSOP87 축약 이론으로 태양 시황경을 계산하면 KASI 발표값과 최대 약 1분 차이로 맞는다. 다만 제품 규칙("기초 역법 데이터는 공공 데이터에서 받는다")상 1차 소스는 KASI 표로 두고, 천문 계산은 검증용이나 범위 밖 보간용으로만 쓰는 것이 맞다.

### Cited Findings
- nongak-jeolgi는 Meeus의 VSOP87 축약식으로 태양 황경을 구해 절기 순간을 찾는다. 2026년 KASI 발표 24절기와 비교한 최대 차이는 1분이었다. KASI API를 쓰지 않은 이유로는 인증키가 필요하고 API가 바뀌면 조용히 깨질 수 있다는 점을 들었다. — [nongak-jeolgi](https://github.com/limdoyun0603/nongak-jeolgi)
- saju-app은 1900~2100년의 4,824개 절기를 6tail lunar와 Meeus/VSOP87(pymeeus)로 따로 계산했고, 모두 1분 이내로 일치했다. KASI와의 오차 수치는 공개하지 않았다. — [sylim9/saju-app](https://github.com/sylim9/saju-app)
- manseryeok-js에 따르면 1900~2100년 절기 순간은 JPL Horizons 태양 위치 대비 최대 3.4초 차이다. 2029년 이후 절대 시각은 ΔT 예측에 달려 있어 1분 차이가 날 수 있다. — [urstory/manseryeok-js](https://github.com/urstory/manseryeok-js)
- KASI도 미래 시각은 지구 자전을 예측할 수 없어 "수 초에서 수분까지 달라질 수 있다"고 명시한다. — [KASI 다운로드](https://astro.kasi.re.kr/kor/almanac/solarTerms/download)
- 축약 VSOP87은 −2000~+6000년에서 1″ 미만의 오차를 낸다고 알려져 있다(Meeus 1998, 2차 인용). — [SciELO JATM 2019](http://www.scielo.br/j/jatm/a/ZZ6L3gWKF9LpvW8tLcQPx8p/?format=pdf&lang=en)

### Inferences
- 태양은 하루에 약 1° 움직이므로 1″는 약 24초에 해당한다(계산값). 그래서 KASI와의 1분 차이는 이론 오차라기보다 분 단위 반올림, ΔT, 장동·광행차 처리 차이에서 오는 것으로 보인다.
- 제품 규칙과의 관계: "공공 데이터에서 받는다"는 규칙은 KASI 표를 진실 원천(source of truth)으로 쓰라는 뜻으로 읽힌다. 따라서 (a) 1920~2100 범위에서는 KASI 표를 그대로 쓰고, (b) 자체 천문 계산은 CI 테스트에서 KASI 표와 ±1분 이내로 맞는지 확인하는 회귀 검증에만 쓴다. 1920년 이전처럼 범위 밖을 계산값으로 채운다면 규칙 예외로 문서화해야 한다(PRODUCT.md 또는 결정 기록). 이렇게 운영하면 규칙과 충돌하지 않는다.

### Gaps
- KASI 발표값과 Meeus 계산값을 수십 년에 걸쳐 체계적으로 비교한 공개 자료는 찾지 못했다. 위 근거는 취미 프로젝트 수준이다.

## 4. 권장 아키텍처: 빌드 타임 정적 테이블 vs 실시간 API

### Takeaway
빌드 타임(또는 일회성 스크립트)에 KASI 데이터를 받아 리포지토리에 정적 테이블로 커밋하고, 런타임에는 API를 호출하지 않는 방식을 권장한다. 데이터는 과거에 대해 불변이고 크기가 작다. data.go.kr 일일 한도와 장애, 인증키 노출 위험도 없앨 수 있다.

### Cited Findings
- 정적화 선례:
  - manseryeok-js: 1391~2050 음력 달 표와 절기 15,845개를 번들에 넣었다. ESM 약 225KB, gzip 약 52KB이고 DB가 없다. — [urstory/manseryeok-js](https://github.com/urstory/manseryeok-js)
  - CalendarApi: GitHub Actions로 KASI 데이터를 정적 JSON으로 주기적으로 갱신한다. — [CalendarApi](https://github.com/taetae98coding/CalendarApi)
  - KR_Holidays_Seasons 같은 정적 저장소도 있다. — [plusdaeho/KR_Holidays_Seasons](https://github.com/plusdaeho/KR_Holidays_Seasons)
- 24절기 일괄 파일은 약 107KB이고, 1920~2100 전체를 한 번 내려받으면 된다. — [KASI 다운로드](https://astro.kasi.re.kr/kor/almanac/solarTerms/download)
- 일진은 60일 주기이므로 기준일 하나와 율리우스적일(`solJd`)만 있으면 산술로 구할 수 있다. KASI `lunIljin`은 이 산술 결과를 검증하는 데 쓰면 된다. — [data.go.kr 음양력 필드](https://www.data.go.kr/data/15012679/openapi.do)

### Inferences
권장 구성(초안):
1. `scripts/fetch-kasi`(일회성, 수동 실행)
   - (a) 24기 입기 시각 1920~2100 파일을 내려받아 UTC 분 단위 JSON으로 변환한다. KST−9h로 바꾸고 "24시 0분"은 다음 날 0시로 정규화한다.
   - (b) `getLunCalInfo`로 1900(또는 1920)~2050 날짜별 음력과 일진을 받는다. 약 5.5만 일이므로 개발계정 일일 10,000건 기준으로 약 6일이 걸린다. 운영계정을 신청하면 하루에 끝난다. 받은 결과는 음력 달 경계 표(달 시작 JD, 윤달 여부, 일수)로 압축한다.
   - 원본 응답과 다운로드 일자, 출처 URL을 `data/kasi/`에 함께 커밋한다.
2. 런타임 순수 함수: 출생 법정 시각 → (IANA `Asia/Seoul`로) UTC → 절입 표 이진 탐색으로 연·월주, JD 산술로 일주, 시주 규칙. LLM에는 계산 결과만 넘긴다(PRODUCT.md 34행).
3. 테스트: KASI `lunIljin`·`lunSecha`와의 일치, 자체 Meeus 계산과 절입 시각의 ±1분 일치, 1954~1961·서머타임 경계 사례.
4. 갱신: 2050년 이후 음력과 2100년 이후 절기는 KASI가 범위를 늘리면 다시 받는다. 최근 연도는 KASI 표기상 "공식 발표 자료 아님"인 값이 있을 수 있으므로 역서 발행 뒤 재확인한다.
5. 서비스 화면과 이용약관에 "역법 데이터 출처: 한국천문연구원(공공데이터포털)"을 표시한다.
- 실시간 API 방식의 단점: 인증키 관리, 일일 한도, 응답 지연, KASI 측 변경 위험, 키가 클라이언트에 노출될 위험이 있다. 장점은 거의 없다(과거 데이터는 불변이다).

### Gaps
- `getLunCalInfo`의 연 단위 일괄 조회(solDay 생략 시 한 달치, numOfRows 최대값)가 정확히 어떻게 동작하는지는 확인하지 못했다. 월 단위로 조회할 수 있다면 호출 수가 약 30분의 1로 준다. 직접 호출해 확인해야 한다.
