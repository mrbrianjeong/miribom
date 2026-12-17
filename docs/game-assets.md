# 마을 화면 게임 에셋 메모

출처는 `data/MIRIBOM_2027_WebGame_Assets_v02`입니다. 이 폴더는 커밋하지 않고, 필요한 것만 `public/game`으로 잘라 복사했습니다. 콘셉트 이미지에 실제 그룹(리센느) 멤버의 모습과 이름, 로고가 있으나, 사용자가 권리 확인을 마쳤다고 알려 주어 사용합니다(2026-12-17).

## 사용한 에셋 (합계 약 0.5MB)

- `public/game/guides/` 5개: `concepts/03_characters/character_sheet.png`에서 가이드 5인의 정면 포즈를 잘라낸 것(원이, 리브, 미나미, 메이, 제나). 담당은 `data/npcs.json`을 따라 도서관, 상점, 전망대, 카페, 공방입니다.
- `public/game/tarot/` 12개: `concepts/06_taro_card/taro_06.png`의 메이저 아르카나 11장과 카드 뒷면을 잘라 모서리를 투명하게 만든 것. 풀이 카드 10장에 장식 삽화로 붙입니다. 운세 내용에는 영향을 주지 않습니다.
- `public/game/sprites/` 12개: `sprites/`의 `sheep`(마을 마스코트 솜이), 오행 보석 5종, `tree`, `fountain`, `lamp`, `telescope`, `bookshelf`, `planter`. webp 256px 이하.

건물은 `components/village/building-art.tsx`의 자체 SVG이고, 마을 색은 `app/globals.css`의 `--village-*` 토큰입니다.

## 카드와 타로의 대응

| 카드 | 타로 |
| --- | --- |
| 사주 원국 | The Magician |
| 대운 | Wheel of Fortune |
| 재물 | The Empress |
| 직업 | The Emperor |
| 연애 | The Lovers |
| 관계 | The High Priestess |
| 월운 | The Hermit |
| 자기계발 | The Fool |
| 세운 | The Chariot |
| 띠 | Strength |

## 한계

- 원본이 시트 한 장에 합쳐진 렌더링이라 해상도가 낮습니다(타로 약 186x266px). 작은 크기로만 보여 줍니다.
- 쓰지 않은 것: `models/` GLB, `ui/` SVG, `textures/`, 나머지 콘셉트 이미지, 타로 소아르카나 시트(`taro_01`~`05`).
