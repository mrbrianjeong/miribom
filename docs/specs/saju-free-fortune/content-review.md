# 풀이 문장 검수 기록

`docs/decisions/interpretation-content.md`에 따라 `approved` 상태의 조각만 사용자에게 노출한다. 지금은 모든 조각이 `ai_reviewed`이고, 사람 검수자가 정해지지 않았다(spec "Setup before implementation").

## 현재 상태 (2026-12-17)

- 조각 149개, 위치: `lib/saju/content/`
- 작성: AI 초안(`ai_draft`). 입력은 `lib/saju/knowledge/`의 규칙표와 리서치 보고서의 개념 설명뿐이고, 시중 해설서·번역·운세 사이트 문장은 쓰지 않았다.
- 검수: AI 1차 검수(`ai_reviewed`). 사람 승인(`approved`) 0개.

| 분류 | 키 | 개수 |
|---|---|---|
| 세운 천간 십성 × 테마 | `annual.stem.tenGod.*` | 50 |
| 세운 지지 관계 × 원국 자리 | `annual.branch.*` | 28 |
| 세운 천간 합·충 × 원국 자리 | `annual.stem.천간합/천간충.*` | 8 |
| 세운 지지의 십이운성 | `annual.lifeStage.*` | 12 |
| 세운에 드는 신살 | `annual.shinsal.*` | 8 |
| 원국 신살 | `natal.shinsal.*` | 12 |
| 월운 십성 | `monthly.tenGod.*` | 10 |
| 띠 | `zodiac.*` | 12 |
| 삼재 | `samjae.*` | 4 |
| 테마 기본 문장 | `theme.neutral.*` | 5 |

## AI 1차 검수에서 확인한 것

- 자동 점검(`lib/saju/content/content.test.ts`): 필수 자리 커버리지 누락 0, 대응 없는 조각 0, 금지 표현 0, 120자 초과 0, 중복 문장 0
- 명리 의미: 각 십성·관계·운성·신살의 전통적 의미와 문장의 방향이 어긋나지 않는지 읽었다. 흉한 의미(충·형·파·해·원진, 편관, 병·사·묘·절, 공망, 삼재)는 불행을 고지하지 않고 대처 방법으로 풀었다.
- 말투: 20–30대 대상 해요체, 가능성 표현("~하기 쉬워요", "~해 보세요")으로 통일했다.

## 사람 검수자가 특히 볼 것

- 연애 테마의 성별 차이: 남성은 재성, 여성은 관성을 연애의 별로 본다(`lib/saju/knowledge/themes.ts`). 이 전통 해석을 그대로 둘지 판단이 필요하다.
- 午未 육합의 오행을 화로 두었다(토로 보는 견해도 있다).
- `natal.shinsal.공망`, `natal.shinsal.원진`처럼 추상적인 문장이 "내 얘기 같다"는 기준에 맞는지.
- 띠 문장(`zodiac.*`)은 2027년 정미년을 전제로 썼다(예: 양띠 "내 해"). 대상 연도가 바뀌면 다시 써야 한다.

## 승인 방법

검수자는 조각의 `review`를 `{ status: "approved", by: "<검수자 이름>" }`으로 바꾼다. 반려하면 `rejected`로 두고 문장을 고친 뒤 다시 검수한다. 승인 후 문장을 고치면 다시 `ai_reviewed`나 사람 작성 상태로 되돌려 재검수한다.
