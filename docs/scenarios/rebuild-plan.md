# 미리봄 전체 재구현 계획 (사용자 결정 반영)

2026-12-17 사용자 지시: 전체 구조를 바꿔 새로 구현한다. 타로 카드를 모으고 내 사주와 미래 운명을 재미있게 보는 기능이 핵심이며, 범위 상한은 없다. 해리포터는 개념(장면 구조)만 참고하고 고유 요소는 쓰지 않는다.

## 확정한 결정(`game-scenario.md`의 열린 질문 답)
- Q8: **일반 풀이는 항상 열려 있다**(사용자의 이전 요구). 카드 수집은 풀이를 막지 않고 "운명 층"을 연다. 카드를 모을수록 타로 펼침(과거·현재·미래, 월별 흐름)과 미래 운명 연출이 풍부해지고, 22장을 다 모으면 최종 "운명의 제단"이 열린다. 모으지 못해도 3번 실패 시 "그냥 받기"로 진행한다.
- Q1: 기존 마을 건물 5곳은 성의 층으로 흡수한다. 마을은 여정의 출발 허브다.
- Q2: 1차는 성 1개(6층). 성·층 구성은 데이터(`lib/quest/places`)로 정의해 성을 늘릴 수 있게 한다.
- Q3: 기존 `rps`, `dice`, `run`은 성 미션으로 재스킨하거나 허브의 보너스 게임으로 둔다. 삭제하지 않는다.
- Q4: 성 걷기 조작은 PR #13 구현을 따른다.
- M-Q1: 광산철도는 측면 2D. M-Q2: 기울이기는 연속값. Q9: 기울기 센서는 1차에서 버튼이 먼저, 센서는 선택.
- 나머지 질문은 각 세션이 `game-scenario.md`의 권장안을 따르고 보고서에 기록한다.

## 카드 체계
- 타로 대아르카나 22장이 수집 대상이다(`lib/quest/types.ts`의 `TAROT_IDS`). 기존 10개 카드 종류(`CardId`)는 풀이 주제 카드로 유지하되, 수집·연출의 중심은 타로 22장이다.
- 타로 문장과 삽화는 모두 직접 쓰고 직접 그린다(외부 저작물 금지).

## 작업 분할과 파일 소유
공통 기반 브랜치는 `feat/quest-base`다. 모든 세션이 여기서 분기하고, 서로의 소유 파일을 수정하지 않는다. 공통 계약(`lib/quest/types.ts`)을 바꿔야 하면 `quest-engine` 세션에 요청한다.

| 세션 | 소유 영역 | 하는 일 |
|---|---|---|
| quest-engine | `lib/quest/{engine,input,progress,places,registry}*`, `components/quest/shell/*`(미션 실행 틀) | 입력 허브(키보드·마우스·터치·기울기), 진행 저장, 미션 레지스트리, 3번 실패 우회, 공통 HUD |
| castle | `components/quest/castle/*`, `lib/quest/castle/*` | 6층 미션 6개와 옥상 이동(집라인·우산·풍선) |
| voyage-mine | `components/quest/{harbor,mine}/*`, `lib/quest/{boat,minecart}*` | 배 타기 미션과 광산철도 미션(`minecart.md`) |
| destiny | `components/quest/destiny/*`, `lib/quest/{tarot,destiny}*`, `public/game/tarot/*` | 타로 22장 삽화·의미, 사주→펼침 매핑, 운명의 제단 공개 연출, 월별 미래 여정 |
| shell | `app/*` 라우트, `components/village/*`, 전체 레이아웃 | 새 여정 지도 홈, 라우팅, 무스크롤 셸, 기존 마을 흡수, 위 네 영역 연결 |

## 공통 규칙
- 모든 화면은 한 화면(무스크롤, `DESIGN.md`). 모바일 375x812와 PC 모두에서 확인.
- 일반 풀이는 항상 나온다. 프리미엄은 추가 서비스다.
- 게임 로직은 순수 함수로 분리해 단위 테스트를 쓴다.
- 지인 입력과 LLM 출력은 저장하지 않는다. `.env.local`은 읽지 않는다.
- 커밋까지만 하고 푸시는 하지 않는다. 메인 폴더 브랜치를 바꾸지 않는다.

## 브랜치와 PR 통합 규칙 (2026-12-17)
- 통합 브랜치는 `feat/quest-base`다. 하위 세션의 PR은 모두 `feat/quest-base`를 대상으로 열고, 전부 모이면 `feat/quest-base` → `main` PR 한 개로 올린다.
- 하위 세션은 완료 전에 `git merge feat/quest-base`로 최신 통합 브랜치를 받아 자기 소유 영역 안에서만 충돌을 해결하고, 커밋만 한다(푸시와 PR 생성은 하지 않는다).
- 병합 순서: quest-engine → (quest-castle, quest-voyage-mine, quest-destiny) → quest-shell. 앞 PR이 들어가면 뒤 브랜치는 다시 `feat/quest-base`를 받는다.
- 확정된 결정은 `game-scenario.md` §8이 정답이다. 옥상 도구 힌트는 12초/30초, 기울기 센서는 1차 범위 제외(버튼 우선)다.
