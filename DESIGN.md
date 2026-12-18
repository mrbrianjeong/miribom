# Design

Where design work starts. Decision contracts in `docs/decisions/` own every
rule; this file holds values and points at the contract that owns each element.

## Values

Source: `app/globals.css` (shadcn preset `b7Vp7bX1M`: mira, taupe base, rose theme). Update this section when that source changes.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `oklch(1 0 0)` | `oklch(0.147 0.004 49.3)` |
| `foreground` | `oklch(0.147 0.004 49.3)` | `oklch(0.986 0.002 67.8)` |
| `card` | `oklch(1 0 0)` | `oklch(0.214 0.009 43.1)` |
| `primary` | `oklch(0.514 0.222 16.935)` | `oklch(0.455 0.188 13.697)` |
| `primary-foreground` | `oklch(0.969 0.015 12.422)` | `oklch(0.969 0.015 12.422)` |
| `secondary` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` |
| `muted` | `oklch(0.96 0.002 17.2)` | `oklch(0.268 0.011 36.5)` |
| `muted-foreground` | `oklch(0.547 0.021 43.1)` | `oklch(0.714 0.014 41.2)` |
| `accent` | `oklch(0.96 0.002 17.2)` | `oklch(0.268 0.011 36.5)` |
| `destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `border` | `oklch(0.922 0.005 34.3)` | `oklch(1 0 0 / 10%)` |

Text roles: `font-sans` and `font-heading` = Pretendard Variable, `font-mono` = Geist Mono.
Radius and spacing: `--radius` = `0.625rem`; spacing follows the Tailwind scale.

## Components

Source: `components/ui`. Update this section when it changes.

- `Alert`
- `Badge`
- `Button`
- `Card`
- `Checkbox`
- `Empty`
- `Field`
- `Input`
- `Label`
- `Progress`
- `Select`
- `Separator`
- `Skeleton`
- `Spinner`
- `Table`
- `Toggle`, `ToggleGroup`

## Layout rule: no page scroll

모든 화면은 `100dvh` 안에 들어가고 문서(`html`, `body`)는 스크롤하지 않는다(`app/layout.tsx`의 `h-dvh overflow-hidden`). 내용이 많으면 `components/pager.tsx`의 한 장씩 넘김(이전·다음, 스와이프, 방향키)이나 탭으로 나눈다. 안쪽 패널의 `overflow-y-auto`는 아주 낮은 화면을 위한 안전장치일 뿐, 설계의 기본이 아니다. 모바일 하단 탭바는 흐름 안에 둔다(`fixed` 아님).

## Mini games

카드는 미니게임에 성공해야 받는다(`lib/game/*` 순수 로직, `components/game/*` 화면, 카드별 게임은 `village-data.ts`의 `GAME_OF_CARD`). 게임은 마우스, 터치, 키보드(Space/Enter)로 모두 되어야 하고, 실패는 무한 재도전이며 `SKIP_AFTER_FAILS`번 실패하면 "그냥 받기"가 열린다. 일반 풀이(결과 목록)는 게임과 무관하게 항상 보인다.

## Rejected patterns

- Rebuilding Button, Field, Card, Dialog and other stock UI as custom markup → [ui-composition](docs/decisions/ui-composition.md)
- 홈은 마을→성 6층→옥상→항구→광산→제단 길을 한 화면에 보여 주는 여정 지도다(`components/quest/journey/*`). 3D 들판(`components/game/world3d-view.tsx`)은 `/journey/village`에서 쓰고, 카드·패널은 `--village-*` 팔레트 토큰과 shadcn 컴포넌트, 의미 토큰으로 만든다. 모달은 `components/ui/dialog.tsx`를 쓴다. 에셋 출처는 [game-assets](docs/game-assets.md).
- Per-screen arbitrary colors instead of semantic tokens → [ui-composition](docs/decisions/ui-composition.md)
- Latin-first fonts (Inter, Geist) for body text → [typography](docs/decisions/typography.md)
- Loading Pretendard as a single full woff2 file → [typography](docs/decisions/typography.md)

## Map

- Components, variants, page shell, layout, and loading/empty/error states → [ui-composition](docs/decisions/ui-composition.md)
- Body and heading font, font loading, document language → [typography](docs/decisions/typography.md)
