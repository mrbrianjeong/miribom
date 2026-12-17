# 타로 22장 배치표 (확정)

정의는 `lib/quest/places.ts`의 `MISSION_CATALOG`입니다. 미션 하나가 카드 한 장을 주고, 22장은 모두 다른 미션에서 나옵니다. 시나리오의 기존 미션이 13개라 카드 22장에는 모자라서, 각 장소에 **선택(optional) 보너스 미션** 9개를 더했습니다. 보너스는 계단·장소 해금을 막지 않지만 최종 제단은 22장이 모두 있어야 열립니다. 담당 세션이 만들기 전까지는 셸의 자리표시 미션으로 돌아가고, "그냥 받기"로도 얻을 수 있어 22장은 항상 모을 수 있습니다.

| 장소 | 층 | 미션 id | 이름 | 카드 | 구분 | 담당 |
|---|---|---|---|---|---|---|
| 마을 | - | `village-start` | 출발의 등불 | fool | 선택 | shell |
| 성 | 1F | `m01-ladder` | 열쇠 사다리 | magician | 필수 | castle |
| 성 | 2F | `m02-books` | 오행 책 분류 | high-priestess | 필수 | castle |
| 성 | 2F | `m02b-shelf` | 비밀 서가 | hierophant | 선택 | castle |
| 성 | 3F | `m03-scale` | 저울 맞추기 | justice | 필수 | castle |
| 성 | 3F | `m03b-vault` | 금고 열기 | empress | 선택 | castle |
| 성 | 4F | `m04-dance` | 얼음 춤 | lovers | 필수 | castle |
| 성 | 4F | `m04b-throne` | 빈 옥좌 | emperor | 선택 | castle |
| 성 | 5F | `m05-brush` | 리듬 붓질 | strength | 필수 | castle |
| 성 | 5F | `m05b-scaffold` | 거꾸로 비계 | hanged | 선택 | castle |
| 성 | 6F | `m06-stars` | 별자리 잇기 | star | 필수 | castle |
| 성 | 6F | `m06b-lens` | 먼 렌즈 | judgement | 선택 | castle |
| 옥상 | - | `t1-zipline` | 집라인 활강 | chariot | 셋 중 하나 필수 | castle |
| 옥상 | - | `t2-umbrella` | 우산 낙하 | wheel | 셋 중 하나 필수 | castle |
| 옥상 | - | `t3-balloon` | 풍선 하강 | temperance | 셋 중 하나 필수 | castle |
| 항구 | - | `b1-boat` | 물길 헤치기 | moon | 필수 | voyage-mine |
| 항구 | - | `b2-fog` | 안개 항로 | death | 선택 | voyage-mine |
| 광산 | - | `mc1-minecart` | 광산철도 전반 | hermit | 필수 | voyage-mine |
| 광산 | - | `mc2-minecart` | 광산철도 후반 | tower | 필수 | voyage-mine |
| 광산 | - | `mc3-crystal` | 수정 동굴 | devil | 선택 | voyage-mine |
| 집 | - | `h1-homecoming` | 집으로 | world | 필수 | destiny |
| 집 | - | `h2-hearth` | 벽난로 불씨 | sun | 선택 | destiny |

## 해금 규칙
- 마을과 성 1층은 처음부터 열립니다. 성 n층은 아래 층의 필수 카드를 모두 가졌을 때 열립니다(내려가는 이동은 항상 허용).
- 옥상은 성 6개 필수 카드가 있어야, 항구는 옥상 세 이동 수단 중 하나, 광산은 항구 필수, 집은 광산 필수까지 클리어해야 합니다.
- 운명의 제단(풀이 공개 연출)은 22장이 모두 있을 때 열리며, 일반 풀이는 카드와 무관하게 항상 나옵니다.

## 등록 방법
각 세션은 자기 미션 모듈에서 `registerMission({ id, place, floor, title, brief, award, load })`를 호출합니다. id·place·award는 위 표와 달라지면 예외가 납니다. 등록 호출은 `components/quest/<영역>/register.ts`에 모으고, 셸 세션이 앱 진입점에서 import합니다.
