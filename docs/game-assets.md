# 마을 화면 게임 에셋 메모

출처는 `data/MIRIBOM_2027_WebGame_Assets_v02`의 `concepts` 이미지와 `data/npcs.json`입니다. 이 폴더는 커밋하지 않고, 필요한 부분만 잘라 webp로 바꿔 `public/game`에 넣었습니다(합계 약 1.7MB). 콘셉트 이미지에 실제 그룹(리센느) 멤버의 모습과 이름, 로고가 있으나, 사용자가 권리 확인을 마쳤다고 알려 주어 사용합니다(2026-12-17). 공개 전에 한 번 더 확인해야 합니다.

## 사용한 에셋

| 폴더 | 내용 | 원본 |
| --- | --- | --- |
| `public/game/scenes/town.webp` | (옛 마을 지도, 지금은 쓰지 않음) | `01_world/town_overview.png` 위쪽 장면(아래 안내 패널 제외) |
| `public/game/scenes/room-*.webp` 5개 | 건물 안 그림(도서관, 천문대, 공방, 카페, 집) | `02_interiors/*.png`의 위쪽 장면 |
| `public/game/guides/{id}.webp` 5개 | 가이드 정면 포즈 | `03_characters/character_sheet.png` |
| `public/game/guides/{id}-faces.webp` 5개 | 표정 4종 | 같은 시트의 Expressions 줄 |
| `public/game/guides/{id}-poses.webp` 5개 | 동작 포즈 3종 | 같은 시트의 Gesture / Action Poses 줄 |
| `public/game/guides/walk.webp` | 걷기 3프레임 | `05_interactions/movement_sheet.png`의 Walk Cycle |
| `public/game/travel/` 6개 | 이동 연출 프레임(걷기, 계단, 사다리, 엘리베이터, 배, 종이비행기) | `05_interactions/movement_sheet.png`의 A~F 미니 장면 |
| `public/game/tarot/major-00`~`21.webp`, `back.webp` | 메이저 아르카나 22장과 뒷면 | `06_taro_card/taro_05.png`(11~21), `taro_06.png`(0~10) |
| `public/game/sprites/` 12개 | 솜이(`sheep`), 오행 보석 5종, 나무, 분수, 가로등, 망원경, 책장, 화분 | `sprites/*.png`를 256px 이하 webp로 변환 |

건물은 쓰지 않고 지도 이미지 위에 한글 버튼을 올립니다. 마을 색은 `app/globals.css`의 `--village-*` 토큰입니다.

## 가이드와 담당 건물

`data/npcs.json` 기준입니다: 원이는 도서관, 리브는 상점, 미나미는 전망대, 메이는 카페, 제나는 공방, 솜이는 광장과 집입니다. 코드에서는 `components/village/guides.ts`에 모아 두었습니다. 다만 `02_interiors`의 천문대 그림에는 리브가, 항구 그림에는 미나미가 그려져 있어 그림과 담당이 어긋납니다.

## 타로

- 풀이 카드 10장에 한 장씩 붙입니다(`CARD_TAROT`): 사주 원국은 The Magician, 대운은 Wheel of Fortune, 재물은 The Empress, 직업은 The Emperor, 연애는 The Lovers, 관계는 The High Priestess, 월운은 The Hermit, 자기계발은 The Fool, 세운은 The Chariot, 띠는 Strength.
- 나머지 12장은 건물의 카드를 모두 모으면 건물당 2장씩 열립니다(`BUILDING_TAROT`). 도감은 장식이며 풀이 값에는 영향이 없습니다.

## 움직임

모두 CSS 애니메이션이며 `prefers-reduced-motion`에서는 꺼집니다. 지도에는 떨어지는 벚꽃, 반짝임, 날아가는 종이비행기, 건물 옆 안내자 아바타의 둥실거림, 줍기 놀이용 종이배 3개가 있습니다(종이배는 꾸미기용이며 저장하지 않음). 건물을 누르면 걷는 아바타와 함께 이동 장면(계단, 사다리, 엘리베이터, 배, 종이비행기)이 약 1.3초 나온 뒤 대화창이 열립니다. 건물 안 그림은 천천히 확대되며 반짝이고, 받은 카드와 타로 도감의 그림은 뒤집히며 나타납니다. 종이배와 종이비행기는 그림 파일이 아니라 `map-motion.tsx`의 SVG입니다.

## 한계

- 원본이 시트에 합쳐진 렌더링이라 해상도가 낮습니다(타로 약 186x266px, 표정과 걷기는 더 작습니다). 작은 크기로만 보여 줍니다.
- 지도와 건물 그림 안의 영어 설명은 원본 그대로입니다. 마을 지도는 한글 버튼과 작은 안내 칩으로 대부분 가렸고, 건물 안 그림의 영어 설명은 그대로 보입니다.
- 걷기 프레임은 배경이 있는 직사각형이라 둥근 틀 안에 넣어 보여 줍니다.

## 쓰지 않은 것

`models/` GLB(3D 시험판은 `c300da6` 커밋에 있고 최종 상태에는 없음), `ui/` SVG, `textures/`, `04_ui/ui_kit.png`의 그림 요소(색과 테두리 스타일만 CSS로 따라 했습니다), 이동 시트의 G 장면(종이배 줍기), 소아르카나 타로 시트 4종(`taro_01`~`04`), 항구 실내 그림, `town_concept`.

## 3D 들판 (`lib/game/world3d.ts`, `components/game/world3d-view.tsx`)

마을 지도 대신 three.js로 만든 3D 들판을 걸어 다닌다. 지형, 물, 다리, 충돌은 `lib/game/world3d.ts`의 순수 함수이고 화면은 같은 데이터로 메시를 만든다. 에셋 파일 없이 도형으로 그린다(언덕, 호수, 시냇물, 다리 2곳, 집 16채, 나무 260그루, 성 5곳, 풀·꽃·바위, 하늘, 구름, 꽃잎, 목적지 빛기둥).

- 조작: WASD·방향키(모바일은 왼쪽 조이스틱), Space·점프 버튼, 마우스·터치 끌기로 시점 돌리기, 성문 앞 노란 링에서 E·Enter·버튼으로 입장.
- 시냇물은 다리로 건너거나 점프로 건넌다. 물에 빠지면 마지막 안전한 땅으로 돌아온다.
- 걷는 캐릭터는 안내자 5명(원이, 리브, 미나미, 메이, 제나) 중 처음에 고르고(이 브라우저에 저장), 들판 왼쪽 위 버튼으로 바꾼다. 그림은 `public/game/guides/<id>-cut.webp`(원본 `<id>.webp`의 배경을 지운 파생 파일)이다.
- 바위는 낮은 것(약 0.7~1.6)은 점프해서 올라설 수 있고, 높은 것은 돌아가야 한다.
- 성 5곳이 카드 10장을 2장씩 나눠 가진다(`CASTLES`). 성 안으로 들어가면 카드 목록이 뜨고, 카드를 누르면 미니게임이다. 성의 카드를 모두 받으면 완료로 표시되고 빛기둥이 꺼진다.
- WebGL을 쓸 수 없으면 성 목록 버튼으로 대신 보여 주어 흐름이 막히지 않는다.

## 미니게임 (카드 받기)

카드는 미니게임에 성공해야 받는다. 모두 캔버스나 DOM으로 직접 그리고, 솜이 그림(`sheep.webp`)과 기존 보석, 장면 그림을 쓴다.

| 게임 | 카드 | 조작 |
| --- | --- | --- |
| 벚꽃길 날기 | 사주 원국, 세운, 연애 | 누르기·Space·↑ |
| 별 받기 | 대운, 재물, 자기계발 | 끌기, ←/→, A/D |
| 솜이 잡기 | 커리어, 관계 | 구멍 누르기, 숫자패드 모양 1~9 |
| 탑 쌓기 | 월운, 띠 | 누르기·Space |

실패는 무한 재도전이고 실패가 쌓일수록 조금 쉬워진다. 3번 실패하면 "그냥 받기"가 열려 풀이가 막히지 않는다.
