# 마을 화면 게임 에셋 메모

출처: `data/MIRIBOM_2027_WebGame_Assets_v02/sprites` (프로시저럴 로우폴리 MVP 팩). 원본 폴더는 커밋하지 않고, 필요한 것만 `public/game/sprites`로 복사했습니다.

## 사용한 에셋 (17개, webp 256px 이하, 합계 약 111KB)

- 동물 NPC: `sheep`(솜이), `owl`(올리), `fox`(꼬리), `rabbit`(토리), `penguin`(펭이)
- `sheep_mint`: `sheep`의 색조만 바꾼 파생본(몽이)
- 오행 보석: `gem_wood`, `gem_fire`, `gem_earth`, `gem_metal`, `gem_water`
- 마을 장식: `tree`, `fountain`, `lamp`, `telescope`, `bookshelf`, `planter`

건물은 에셋을 쓰지 않고 `components/village/building-art.tsx`의 자체 SVG로 그렸습니다. 마을 색은 `app/globals.css`의 `--village-*` 토큰입니다.

## 사용하지 않은 것

- `concepts/` 이미지: 실제 그룹 멤버의 모습과 이름, 브랜드 로고가 들어 있어 공개 서비스 사용 전에 권리 확인이 필요합니다. 한 장에 여러 장이 합쳐진 시트라 그대로 쓰기도 어렵습니다.
- 인물 가이드 초상과 이름(원이, 리브, 미나미, 메이, 제나): 같은 이유로 제외했습니다.
- `models/` GLB, `ui/` SVG, `textures/`: 이번 2D 마을에서 필요하지 않았습니다.

## 이름

안내 캐릭터 이름(솜이, 올리, 꼬리, 토리, 펭이, 몽이)은 가칭입니다.
