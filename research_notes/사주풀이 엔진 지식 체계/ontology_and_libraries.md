# 사주/명리 지식의 기계 판독 표현과 오픈소스 계산 라이브러리 (2026-12 기준)

조사 범위: (A) 명리학·주역·운세 지식을 온톨로지, 지식그래프, 구조화 데이터셋으로 표현한 선례. (B) 사주팔자 계산 라이브러리의 정확도, 라이선스, 한국 시간 처리. 별(stars)·버전 수치는 조사 시점(2026-12)에 GitHub 페이지에서 확인한 값이다.

## 1. 명리학·八字·周易 온톨로지/지식그래프 선례와 LLM+사주 연구

### Takeaway
명리학을 OWL/RDF 온톨로지나 지식그래프로 형식화한 학술 논문·오픈소스는 이번 조사에서 찾지 못했다. 실제로 널리 쓰이는 패턴은 "결정론적 계산 엔진(만세력) → 규칙 팩/참조 문서 → LLM 서술" 하이브리드다. 학술 쪽에서는 arXiv의 BaZi 페르소나 벤치마크 1편이 가장 가깝다.

### Cited Findings
- 국문 검색("사주 명리학 온톨로지 지식그래프")에서 명리학에 온톨로지를 직접 적용한 KCI 논문은 나오지 않았다. 나온 것은 일반 온톨로지 학습 논문(류민우·차시호 2022, 컴퓨터교육학회 논문지 25(1))과 명리학 인문 연구들이다. — [KCI 온톨로지 학습 기반 지식 그래프 구축](https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002808622)
- 김태연(2024) 「사주명리학 연구 동향과 다분야 활용 확대에 대한 고찰」은 2006~2024년 KCI 논문 205편의 동향을 분석했다. 선행연구 목록의 출발점으로 쓸 만하다. — [KCI](https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003163885)
- 개념 스키마 설계에 참고할 인문 연구:
  - 「명리학 십성 개념의 성립과 확장」(Industry Promotion Research, 2022): 십성을 일간 중심의 생극 관계로 정의한다. — [KoreaScience PDF](https://www.koreascience.or.kr/article/JAKO202209059084683.pdf)
  - 신정원 「命理學의 命運 敍事에 관한 연구」: 육친이 음양오행의 생극제화에서 파생되는 구조를 분석한다. — [성균관대 PDF](https://ddmh.skku.edu/ddmh/instisute/search.do?mode=download&articleNo=185157&attachNo=157555)
  - 김성현(2023) 「사주명리학의 기호학적 위상」: 사주를 기호 체계로 본다. — [KCI](https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002945619)
- arXiv:2510.23337 "BaZi-Based Character Simulation Benchmark"는 "symbolic BaZi features"를 LLM과 결합한 최초의 BaZi 페르소나 QA 데이터셋과 시스템을 주장한다. Celebrity 50 벤치마크(50명, 488문항)를 썼고, 다수 문항을 LLM(Qwen)이 생성했으며, 출생정보는 astro.com 출처다. 후속 과제로 도메인 지식베이스와 학파별 학습을 제안할 뿐 KG를 구축하지는 않았다. — [arXiv PDF](https://arxiv.org/pdf/2510.23337)
- 중국어권 오픈소스 LLM+八字 프로젝트들도 KG가 아니라 "프로그램 排盘 + LLM 해석" 구조다. — [검색 결과 종합: GitHub](https://github.com/ZHENYI-ORG/zhenyi-mingli-ai)
  - ZHENYI(真一): 27B 명리 모델이다. 백엔드가 생년월일을 검증하고 排盘해 四柱·大运을 계산한 뒤 모델에 넘긴다. 盲派 중심에 旺衰·子平·调候를 융합했고, 실제 명례 2만+ 건으로 학습했다. — [GitHub](https://github.com/ZHENYI-ORG/zhenyi-mingli-ai)
  - HeiGe-SuanMing: "脚本先计算，方法论再解释" 방식으로 재현·감사 가능한 排盘을 지향한다. — [GitHub](https://github.com/HeiGeAi/HeiGe-SuanMing)
  - mingli-skills: Claude Code·LLM Agent용 5대 명리 체계 Skill 시스템이다. 방법론 문서 약 1.4MB에 排盘 엔진을 더했고, LLM은 추론, 스크립트는 정밀 계산을 맡는다. — [GitHub](https://github.com/weizeW/mingli-skills)
  - ZhiMing(知命): LLM 호출 없는 결정론적 계산 도구 10개를 MCP 서버로 제공하고, 이것으로 LLM 환각을 검증한다. — [ruanyf/weekly #13893](https://github.com/ruanyf/weekly/issues/13893)
  - AI-xuanxue-todo: 황력 규칙 120개와 RAG 지식베이스 78건을 쓴다. — [GitHub](https://github.com/comiGIGI-lab/AI-xuanxue-todo)
- 한국 사례:
  - SAJUGURI(LLM+RAG 사주 서비스)는 "용신 오행에 맞는 직업군, 일주별 연애 패턴, 신살의 구체적 발현 방식"이 LLM 사전학습에 충분하지 않다고 보고, RAG로 검증된 지식을 주입한다. 정확도는 RAG가, 표현은 LLM이 맡는 구조다. — [GitHub](https://github.com/lxxzdrgnl/SAJUGURI)
  - 사주GPT 보도: 자체 만세력 연산 엔진이 오행·천간지지·십성·신살·대운·세운을 결정론적으로 계산하고, LLM이 문장화하는 '듀얼 엔진' 구조다. — [패트론타임스](https://www.patrontimes.co.kr/news/506606)
- 한국 오픈소스 엔진 가운데 해석 규칙을 "rule pack"으로 분리한 사례가 있다. oh-my-saju는 `calculation-baseline` 규칙 팩(십이운성 포함)과 `sanming-symbolic-curated`(신살 17개 규칙)를 둔다. — [GitHub oh-my-saju](https://github.com/JaeSang1998/oh-my-saju)
- jaeyeonling/saju(Kotlin)는 계산(saju-core)·한국 보정(saju-korea)·해석(saju-interpretation)을 모듈로 분리하고 "학파 스위치"를 둔다. 신강신약·용신·격국은 "검증된 정답이 없어" 결정성만 보장한다고 명시한다. — [GitHub](https://github.com/jaeyeonling/saju)

### Inferences
- 공개된 표준 온톨로지가 없으므로 스키마는 자체 설계해야 한다. 선례들이 다루는 엔티티는 천간(10), 지지(12), 오행(5), 음양, 60갑자, 지장간, 십신(10), 십이운성(12), 신살, 납음, 절기(24), 대운·세운이다. 관계는 생/극(오행), 합(천간합·육합·삼합·방합)/충/형/파/해/원진, 일간 기준 십신 매핑으로 정리된다. 이를 TS 상수 테이블과 순수 함수, JSON 규칙 팩으로 표현하는 쪽이 OWL보다 실무 선례에 가깝다.
- 해석 레이어는 학파별로 갈리므로(SAJUGURI, jaeyeonling, ZHENYI 모두 언급) 규칙에 출처·학파 메타데이터를 두고 교체 가능하게 설계하는 것이 공통 교훈이다.
- LLM 접지(grounding) 방식은 공통적으로 (1) 계산은 LLM 밖에서 결정론적으로 하고 (2) 계산 결과와 규칙 근거를 컨텍스트로 주입하는 것이다. ZhiMing처럼 사후 검증하는 경우도 있다.

### Gaps
- CNKI의 "命理 本体/知识图谱" 학술 논문은 직접 검색하지 못했다(CNKI 접근 불가). 존재 여부는 미확인이다.
- IEEE·RISS에서 명리 온톨로지(OWL) 논문은 확인하지 못했다. KCI에서 LLM/RAG를 사주에 적용한 학술 논문도 이번 검색에서는 찾지 못했다.

## 2. 공개 데이터셋 (64괘, 신살, 십신, 한국어 해석 코퍼스)과 라이선스

### Takeaway
64괘 구조 데이터는 CC0·CC BY 4.0 등 상업 이용 가능한 선택지가 여럿 있다. 한국어 사주 해석 코퍼스는 사실상 tellang/yeji 계열뿐이며, 하위 데이터셋의 라이선스와 출처가 불명확하다. 대형 BaZi 해석 데이터(nhatnguyet)는 2026-11-20부터 CC BY-NC로 바뀌어 상업 이용에 허가가 필요하다.

### Cited Findings
- **tellang/yeji-meta**(HF): 메타 저장소의 라이선스 필드는 "mit"이다. 하위 데이터셋의 라이선스는 페이지에 표시되지 않았다. 하위 데이터셋은 다음과 같다. 번역이 사람·기계·LLM 중 무엇으로 이뤄졌는지와 원천 텍스트 출처는 명시되지 않았다. — [HF](https://huggingface.co/datasets/tellang/yeji-meta)
  - yeji-bazi-translated-ko: BaZi 중→한 번역 262,980 샘플
  - yeji-bazi-rules: RAG용 해석 규칙 51+ 문서
  - yeji-iching: 64괘
  - yeji-jami-consultation: 자미두수 Q&A 7,983건
  - yeji-processed: 43,704건
- **nhatnguyet** 계열: 코드는 MIT, 역법 데이터·용어·테스트 벡터는 CC BY 4.0이다. 해석·지식 데이터셋은 "CC BY-NC 4.0 from 20 November 2026"이고, 그 이전 릴리스는 CC BY 4.0을 유지한다. 고전 원문은 퍼블릭 도메인(디지털화는 CC BY 4.0)이다. — [GitHub](https://github.com/Nhat-Nguyet/nhatnguyet-lunar-ziwei-bazi-numerology)
  - bazi-readings: 1,761,936 명식, 1.26GB
  - bazi-knowledge: 973 units, 고전 구절 1,589
  - 64-que-kinh-dich: 64괘 HF 데이터셋 — [HF](https://huggingface.co/datasets/nhatnguyet/64-que-kinh-dich)
- **daopath-terms-dataset**: 64괘, BaZi 십신 10, 자미 14성, 위키 38편을 EN/简/繁/AR로 제공한다. **CC0**이다. — [GitHub](https://github.com/HeTaobaba123/daopath-terms-dataset)
- **ask-yi-i-ching**: 중영 대역 주역 64괘(450 구절)이며 **CC BY 4.0**이다. — [GitHub](https://github.com/manpoai/ask-yi-i-ching)
- **muyen/decoding-iching**: SQLite로 64괘, 384효, 8괘, 십익, Wilhelm 영역을 제공한다. 라이선스는 미확인이고, Wilhelm 영역 자체의 저작권도 확인이 필요하다. — [GitHub README](https://github.com/muyen/decoding-iching/blob/main/README_EN.md)
- **cardmove/eastern-cultural-astronomical-datasets**(HF): 6 config, 303 레코드로, iching_64_hexagrams(6비트 효 표현)와 진태양시 BaZi 테스트 벡터를 담는다. 홍보성 DEV 글 출처이며 라이선스는 미확인이다. — [DEV](https://dev.to/cardmove/pip-install-cardmove-bazi-6-config-hugging-face-dataset-deterministic-true-solar-time-bazi-2027-5a9k)

### Inferences
- 64괘 구조(괘명, 상하괘, 효 비트)는 CC0 데이터(daopath)나 직접 생성으로 충분하다. 괘사·효사 원문은 퍼블릭 도메인이지만, 한국어 번역문은 별도 저작권이 있으므로 자체 작성해야 한다.
- 신살표·십신표는 공개 데이터셋에 의존하기보다 공식 정의(규칙)를 TS로 직접 코딩하는 편이 낫다. 규칙 자체는 짧고, 학파 차이를 통제할 수 있기 때문이다.
- 한국어 해석 코퍼스는 라이선스·출처 불명(yeji)이거나 NC(nhatnguyet)라서 상업 서비스의 근거 데이터로 쓰기에는 리스크가 크다.

### Gaps
- 독립된 "신살 테이블" 전용 공개 데이터셋은 찾지 못했다.
- yeji 하위 데이터셋의 개별 라이선스와 yeji-bazi-rules 스키마는 dataset card를 직접 확인해야 한다.

## 3. 계산 라이브러리 평가

### Takeaway
기능 폭과 성숙도는 6tail의 lunar-javascript와 tyme4ts(MIT)가 가장 높다. 다만 중국 역법(UTC+8 합삭) 기준이고 한국 표준시 연혁·서머타임·진태양시는 처리하지 않으므로 입력을 앱이 보정해야 한다. KASI 기준 데이터와 한국식 시간 보정을 내장한 TS 대안으로는 npm `manseryeok`(yhj1024, MIT, 약 40KB)이 가장 실용적이다. 다만 신살·12운성이 없어 보완이 필요하다.

### Cited Findings
**6tail/lunar-javascript** (npm `lunar-javascript`)
- 개요: MIT, 약 1.8k stars, 312 forks, master 커밋 138, open issue 39다. 설명에 "八字、五行、十神、建除十二值星"이 나온다. — [GitHub](https://github.com/6tail/lunar-javascript)
- EightChar API(공식 문서): — [6tail 八字 문서](https://6tail.cn/calendar/lunar.bazi.html)
  - 십신 `getYearShiShenGan/Zhi()` 등
  - 장간 `getYearHideGan()`(1~3개)
  - 지세(십이운성) `getYearDiShi()`
  - 납음 `getYearNaYin()`, 태원/명궁/신궁 `getTaiYuan/getMingGong/getShenGong`
  - 운 `getYun(gender, sect)` → `getDaYun()` → `getLiuNian()`, `getXiaoYun()`
- 자시 유파(같은 문서): "流派1认为晚子时日柱算明天，流派2认为晚子时日柱算当天，两种流派都认为晚子时时柱算明天." EightChar 기본값은 流派2다. 반면 `getYun()`의 sect를 주지 않으면 기본 流派1을 쓴다. 기본값이 서로 다르므로 주의해야 한다. — [6tail 八字 문서](https://6tail.cn/calendar/lunar.bazi.html)
- 신살: 문서 목차에는 일진 길흉용 "吉神凶煞"만 있고 八字 전용 신살 메서드는 보이지 않는다. — [6tail API 목차](https://6tail.cn/calendar/api.html)
- TS 타입, 번들 크기: GitHub 페이지에서 확인하지 못했다. npm 페이지는 403으로 미확인이다.

**6tail/tyme4ts** (npm `tyme4ts`)
- MIT, 약 529 stars다. "Lunar 的升级版，拥有更优的设计和扩展性"로, 공력·농력·장력·회력·간지·절기 등을 지원한다. Java·PHP·Rust 버전도 있다. — [GitHub](https://github.com/6tail/tyme4ts)
- 릴리스: v1.5.6(11월 10일)에서 时辰干支 계산 속도를 개선했다. v1.5.5에서 2027 휴일을 추가했고, v1.5.3에서 `getMonthWithLeap()`을 deprecated하고 `getMonthValue()`로 대체했다. 활발히 유지보수 중이다. — [Releases](https://github.com/6tail/tyme4ts/releases)
- 기능 세부(공식 문서): `LunarHour.getEightChar()`. 자시 처리는 `EightCharProvider`가 맡는다. — [6tail tyme 문서](https://6tail.cn/tyme.html)
  - `DefaultEightCharProvider`: 晚子时 日柱를 다음날로 친다.
  - `LunarSect2EightCharProvider`: 晚子时 日柱를 당일로 친다.
  - 인터페이스를 구현해 커스텀할 수 있다.
  - 지원 범위는 약 1~9999년이다.
  - lunar-javascript(기본 流派2)와 기본값이 반대다.
- 십신·장간·십이운성·대운(童限)·신살·진태양시 지원 여부는 문서 앞부분(100k자)에서 확인하지 못했다(아래 Gaps 참조).

**한국 음양력 변환 전용**
- `korean-lunar-calendar`(usingsky): MIT, v0.4.0이다. KASI 기준 오프라인 변환과 `getKoreanGapja()`를 제공한다. 범위는 음력 1000-01-01~2050-11-18, 양력 1000-02-13~2050-12-31이다. Python판도 있다. 절기·사주 계산은 없다. — [GitHub](https://github.com/usingsky/korean_lunar_calendar_js), [npm](https://www.npmjs.com/package/korean-lunar-calendar)
- `kor-lunar`(kahyou22): MIT, v1.7.0이다. KASI 데이터 기반으로 세차·월건·일진을 제공하고, 범위는 1890~2050이다. 데이터는 2025-05-20에 갱신됐다. — [GitHub](https://github.com/kahyou22/kor-lunar-js)
- `@fullstackfamily/manseryeok`(sollamu/urstory manseryeok-js): KASI 데이터 기반이다. — [GitHub urstory](https://github.com/urstory/manseryeok-js)
  - 범위는 1391~2050년이다(README 버전에 따라 1000~2050 또는 1900~2050으로도 표기된다).
  - v1.2.0에서 `clock: 'korea-legal'`(한국 표준시·서머타임)을 추가했다.
  - v1.3.0에서 균시차 `equationOfTime`을 추가했다(1800~2050, JPL Horizons와의 차이 최대 1.4초 주장).

**한국형 사주 엔진(KASI 기준, 한국 시간 보정 내장)**
- `manseryeok`(yhj1024): — [GitHub](https://github.com/yhj1024/manseryeok)
  - MIT, 49 stars다. "런타임 의존성 없음, 패키지 약 40KB".
  - 음력은 KASI API "정본"이다. 절기는 내장 테이블로, KASI와 "분 단위" 일치를 주장한다(범위 밖은 Meeus).
  - 일주는 KASI 일진표와 전 범위 일치를 주장하고, 6tail/lunar-javascript와 교차 테스트한다.
  - 사주 입력 범위는 양력 1800~2300년이다.
  - 십신, 대운(gender 지정 시), 공망을 제공한다. "신살(神煞)·12운성 미제공"이고, 지장간은 미언급이다.
  - 진태양시 옵션 `trueSolarTime: { longitude, applyEquationOfTime, applyHistoricalDst }`(기본 경도 127.5)와 `dayBoundary: 'midnight'|'jasi'|'splitJasi'`를 제공한다.
- `saju-engine` / oh-my-saju(JaeSang1998): — [GitHub](https://github.com/JaeSang1998/oh-my-saju)
  - Apache-2.0, 2 stars다. 정식 npm 배포 전일 가능성이 있다("npm 패키지 배포 전에는" 소스를 사용하라는 문구).
  - 겉보기 지심 태양황경으로 절기 순간을 계산하고, 전체 지장간·십신·공망·근사 대운·12운성·신살 17규칙을 제공한다.
  - 검증 근거: KASI/data.go.kr 음력 200건과 일진 115건, 1391~2100 양방향 변환 259,307일, 일본 국립천문대 2024 절기와의 비교.
  - 시간 처리: IANA tz(moment-timezone, tzdb 2026c), 서울 DST 전환 24회, 존재하지 않거나 중복되는 현지 시각 처리, `local-apparent-solar` 진태양시, 3종 자시 경계, 적용한 보정량 기록.
- jaeyeonling/saju: Kotlin/JVM(Maven `io.github.jaeyeonling:saju-core` 0.1.0)이라 TS 프로젝트에서 직접 쓸 수는 없다. — [GitHub](https://github.com/jaeyeonling/saju)
  - MIT다. VSOP87/Meeus 자체 엔진을 쓰고, tyme4j 골든벡터 대비 절기 최대 오차 26초(1900~2050, 3,624건)다.
  - 합삭이 자정 ±5분일 때 음력 하루 오차가 날 수 있다고 명시한다. KASI와는 2017 윤달처럼 의도적으로 다를 수 있다.
  - 파이프라인은 "서머타임 → 표준시 자오선 → 진태양시 → 자시/절기" 순이다.
- 기타 TS 엔진(README 수준, 미검증): 모두 한국 법정시·DST·진태양시·자시 학파를 다룬다고 주장한다. — [검색 결과](https://github.com/awesomezun/manse_engin)
  - awesomezun/manse_engin: 의존성 0인 순수 TS다.
  - doubleu-mino/saju-tools
  - `saju-kr`(npm, 대운·세운·월운)
- `@nhatnguyet/bazi`: MIT, ESM+TS 타입, 의존성 0이다. — [GitHub](https://github.com/Nhat-Nguyet/nhatnguyet-lunar-ziwei-bazi-numerology)
  - 장간·십신·12운성·symbolic stars·대운/소운을 제공하고, KR(UTC+9) 국가 설정을 지원한다.
  - 일주는 기본 23시 경계(`ziHour` 옵션)다.
  - 테스트 벡터는 자사 레퍼런스 엔진이 생성한 것이고, NASA/IMCCE와 대조한다.
  - KASI를 명시하지 않고 진태양시도 언급하지 않는다.

### Inferences
- **추천 구성안**: KASI 정합성과 한국 시간 보정은 `manseryeok`(yhj1024) 같은 한국형 엔진이나 자체 보정 레이어로 확보한다. 지장간·12운성·신살·대운 세부는 자체 TS 규칙 테이블로 구현하거나, lunar-javascript/tyme4ts를 "보정된 현지 진태양시 + KST(UTC+9) 기준 날짜"로 호출해 간지 계산만 위임한다.
- 6tail을 쓸 경우 음력 날짜(월·윤달)는 중국 기준이므로 한국 음력 생일 입력 변환에 쓰면 안 된다. 사주 4주는 절기 순간과 일진(60갑자 순환)에 좌우되므로 시간대만 올바르게 맞추면 대부분 일치한다. 다만 절기 경계 근처의 출생 시각은 교차 검증 테스트가 필요하다.
- 6tail 두 라이브러리의 자시 기본값이 반대(lunar EightChar=流派2, tyme Default=다음날)이므로 앱에서 명시적으로 고정해야 한다.
- stars가 낮은 한국 엔진(oh-my-saju 2, jaeyeonling 1)은 검증 방법론은 좋지만 지속성 리스크가 있다. 테스트 벡터와 설계 참고용으로 활용하는 것이 안전하다.

### Gaps
- lunar-javascript의 npm 최신 버전·번들 크기·TS 타입 동봉 여부는 npm 403으로 미확인이다. lunar-typescript 패키지는 별도로 조사하지 못했다.
- tyme4ts의 십신·장간·십이운성·대운·신살 API는 문서 후반부(100k자 이후)를 읽지 못해 미확인이다. 6tail 문서 `6tail.cn/tyme.html`의 offset 100000 이후를 확인해야 한다.
- lunar-python은 조사하지 못했다. 각 라이브러리의 정확도 주장은 저자 자체 주장이며 독립 검증되지 않았다.

## 4. 한국 시간 문제 (표준시 연혁, 서머타임, 진태양시, 야자시/조자시)

### Takeaway
중국계 라이브러리(6tail)는 한국 표준시 연혁, 서머타임, 진태양시를 처리하지 않으므로 앱이 입력을 보정해야 한다(Asia/Seoul tz + 경도 보정). 한국 만세력 앱과 한국형 엔진은 표준시·서머타임을 자동 보정하고, 진태양시와 야자시/조자시를 옵션으로 두는 것이 일반적이다.

### Cited Findings
- 표준시 연혁: 1912-01-01~1954-03-20은 UTC+9, 1954-03-20(또는 21)~1961-08-09는 UTC+8:30(127.5°E), 1961-08-10 이후는 UTC+9다. 시작일은 출처마다 하루씩 다르다. 1908~1911년 UTC+8:30 시기는 [Wikipedia Time in South Korea](https://en.wikipedia.org/wiki/Time_in_South_Korea) 항목에 있으나 이번 조사에서는 본문을 직접 확인하지 못했다. — [시선뉴스(엑스온 자료)](https://www.sisunnews.co.kr/news/articleView.html?idxno=245181)
- 서머타임은 1948~1951, 1955~1960, 1987~1988에 총 12회 시행됐다. 1955년은 5/5 0시→1시~9/9(UTC+9:30), 1987년은 5/10 2시→3시~10/11, 1988년은 5/8~10/9(UTC+10)였다. 1955~60년 여름 출생자는 최대 1시간 30분까지 차이 날 수 있다. — [시선뉴스](https://www.sisunnews.co.kr/news/articleView.html?idxno=245181)
- 경도 보정: 서울 경도 기준 -32분(현행 UTC+9 시기)이다. 1954~61년(UTC+8:30) 출생자는 -2분이다. 예를 들어 1988-05-10 00:30 서울 출생은 서머타임 1시간과 경도 32분을 빼서 5/9 22:58이 된다. — [시선뉴스](https://www.sisunnews.co.kr/news/articleView.html?idxno=245181)
- 균시차까지 반영하면 보정폭이 날짜에 따라 달라진다. jaeyeonling/saju 예시로 서울 1990-03-15 07:00은 -41.2분이다. — [GitHub](https://github.com/jaeyeonling/saju)
- yhj1024/manseryeok 예시: 07:05 KST가 서울 진태양시 약 06:33이 되어 진시가 아니라 묘시가 된다. 과거 표준시·서머타임은 IANA 데이터로 반영한다. — [GitHub](https://github.com/yhj1024/manseryeok)
- urstory/manseryeok-js 예시: 1988-07-01 00:10(서머타임 UTC+10)은 표준시로 6/30 23:10이므로 일주가 6/30이 된다. — [GitHub](https://github.com/urstory/manseryeok-js)
- 포스텔러 만세력: 앱 설명에 따르면 "동경시/서머타임 자동 보정"을 하고, "시태양시, 야자시/조자시, 12간지 시진법"을 선택하게 한다. 사주 이론도 선택 적용할 수 있다. 기본값은 미확인이다. — [App Store](https://apps.apple.com/kr/app/%ED%8F%AC%EC%8A%A4%ED%85%94%EB%9F%AC-%EB%A7%8C%EC%84%B8%EB%A0%A5-%EC%82%AC%EC%A3%BC%ED%92%80%EC%9D%B4-%EC%98%A4%ED%96%89-%EC%A0%88%EA%B8%B0-%EA%B7%80%EC%9D%B8/id6480584804?l=en-GB), [Google Play](https://play.google.com/store/apps/details?id=com.forceteller.sajuAlmanac&hl=en_US)
- 사주포럼 전문가용 만세력: 야자시 적용 여부를 선택할 수 있고, 서머타임 기간과 1954-03-21~1961-08-09 127.5° 표준시를 자동 반영한다. — [사주포럼](https://www.sajuforum.com/01forum/manse_pro/manse_pro.php)
- 사주만세: 서머타임 자동 보정과 출생지별 경도 보정을 하며, 야자시가 기본 적용된다. — [sajumanse.com](https://sajumanse.com/calculation/)
- 자시 처리 3관법(yhj1024 예시, 2024-03-10 23:30): `midnight`는 계유일 임자시, `jasi`는 갑술일 갑자시, `splitJasi`(야자시)는 계유일 갑자시다. — [GitHub](https://github.com/yhj1024/manseryeok)
- 6tail 라이브러리의 자시 처리는 3절과 같다(lunar 流派1/2, tyme EightCharProvider). 진태양시·한국 DST 처리는 두 라이브러리 문서에서 확인되지 않았다. — [6tail 八字 문서](https://6tail.cn/calendar/lunar.bazi.html), [tyme 문서](https://6tail.cn/tyme.html)

### Inferences
- 앱 입력 파이프라인을 다음 순서로 둔다: (1) 법정 시계시각과 출생지를 받는다 → (2) IANA `Asia/Seoul`로 UTC 변환(표준시 연혁·DST 반영) → (3) 출생지 경도(+선택적 균시차)로 지방 진태양시를 산출 → (4) 자시 정책(야자시/조자시/자정)을 적용 → (5) 간지 계산. 1908~1911과 1954~1961은 tzdb의 Asia/Seoul 이력에 의존하게 되므로 tzdb 버전 고정과 테스트가 필요하다.
- 진태양시 적용 여부와 자시 정책은 학파·사용자 기대가 갈리므로(포스텔러·사주포럼 모두 옵션 제공) 사용자 설정으로 노출하고, 결과에 적용한 보정량을 표시하는 것이 바람직하다(oh-my-saju의 보정량 기록 설계 참고).
- 서머타임 종료 시각 전후의 중복 시각(예: 1987-10-11 02:00~03:00)은 모호하므로 UI에서 처리 정책을 정해야 한다.

### Gaps
- 원광만세력의 진태양시·야자시 기본 처리는 확인하지 못했다.
- 1908-04-01~1911-12-31 UTC+8:30 구간의 정확한 시작·종료일은 1차 출처로 확인하지 못했다(Wikipedia 본문 미열람).
- 한국 1948~1951년 서머타임 개별 시작·종료일 표는 이번 출처에 없었다.

## 5. 중국 음력 vs 한국 음력(KASI) 불일치

### Takeaway
계산법은 같고 기준 자오선만 다르다(한국 135°E/UTC+9, 중국 120°E/UTC+8). 그래서 합삭이 한국 시각 0~1시 사이에 오면 초하루가 하루 어긋나고, 드물게 윤달 위치도 달라진다. 중국 라이브러리의 음력 날짜를 한국 사용자에게 그대로 쓰면 1997·2012·2017·2027 등에서 틀린다.

### Cited Findings
- 한·중 음력의 차이는 표준자오선뿐이다. 2017년 한국은 윤5월→6월 순이었고 중국은 6월→윤6월 순이었다. 2012년은 한국 윤3월→4월, 중국 4월→윤4월이었다. — [KoreaScience 논문 PDF](https://koreascience.or.kr/article/JAKO201706163145174.pdf)
- 1997년 설: 한국 합삭은 2/8 0:06이라 설이 2월 8일이고, 중국 합삭은 2/7 23:06이라 2월 7일이었다. 실제로 무역 피해 사례가 보도됐다. — [한국경제 1997](https://www.hankyung.com/article/1997020303191)
- 설날 기준으로 1988·1997·2027년에 중국이 한국보다 하루 빠르다. 2027년 설은 한국 2/7(일), 중국 2/6(토)이다. 약 3년마다 한 달 정도 날짜가 다른 구간이 생기며(예: 2020, 2023), 2092년도 해당한다. — [나무위키 설날](https://namu.wiki/w/%EC%84%A4%EB%82%A0), [서울대 계승혁 교수 글](https://www.math.snu.ac.kr/~kye/others/lunar.html)
- 한 음력 변환기는 검증 사례로 1997, 2012(윤3월), 2017(윤5월), 2026년 9월, 2027·2028 설을 들며 KASI와 일치함을 밝힌다. 한국 공식 기준은 우주항공청 월력요항과 한국천문연구원 역서다. — [sembeop 음력 변환기](https://sembeop.com/lunar-calendar/)
- KASI 기준 2017 윤5월은 2017-06-24~07-22다. 중국은 7/23이 윤6월 1일이었다. — [jptcalc](https://www.jptcalc.kr/calc/tools/lunar-calendar/), [Daum 팁](https://tip.daum.net/question/96330235)
- jaeyeonling/saju는 tyme4j 골든벡터로 검증하면서 KASI와 2017 윤달 등이 "의도적으로 다를 수 있다"고 명시한다. 6tail 계열이 중국 기준임을 방증한다. — [GitHub](https://github.com/jaeyeonling/saju)

### Inferences
- 사주 4주 자체(절기 기준 월주, 60갑자 일주)는 한·중 음력 차이의 영향을 받지 않는다. 영향을 받는 것은 (1) 음력 생일 입력을 양력으로 변환할 때(특히 윤달 여부)와 (2) 음력 날짜 표시·음력 기반 운세다. 따라서 음양력 변환은 KASI 기반 라이브러리(korean-lunar-calendar, kor-lunar, manseryeok)를 쓰고, 6tail은 쓰더라도 간지 계산에만 한정해야 한다.
- 2026년 9월, 2028 설 같은 근미래 불일치 구간을 회귀 테스트 케이스로 넣어야 한다.
- KASI 기반 JS 라이브러리 대부분이 2050년까지만 지원하므로, 장기 운세(대운 80년 이상)에서 2050년 이후 음력 표시가 필요하면 천문 계산 폴백이 필요하다(yhj1024는 2050~2100 천문 계산).

### Gaps
- 2026년 9월, 2028년 불일치의 정확한 날짜는 1차 출처(KASI)로 확인하지 못했다.
- KASI 공식 보도자료나 문서 원문은 이번 검색에서 확보하지 못했다.
