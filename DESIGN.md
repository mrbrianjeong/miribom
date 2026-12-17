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

## Rejected patterns

- Rebuilding Button, Field, Card, Dialog and other stock UI as custom markup → [ui-composition](docs/decisions/ui-composition.md)
- 마을 화면(`components/village`)의 지도 면은 `--village-*` 팔레트 토큰을 쓴다. 그 안의 건물 라벨과 카드는 여전히 shadcn 컴포넌트와 의미 토큰으로 만든다. 모달은 `components/ui/dialog.tsx`를 쓴다. 에셋 출처는 [game-assets](docs/game-assets.md).
- Per-screen arbitrary colors instead of semantic tokens → [ui-composition](docs/decisions/ui-composition.md)
- Latin-first fonts (Inter, Geist) for body text → [typography](docs/decisions/typography.md)
- Loading Pretendard as a single full woff2 file → [typography](docs/decisions/typography.md)

## Map

- Components, variants, page shell, layout, and loading/empty/error states → [ui-composition](docs/decisions/ui-composition.md)
- Body and heading font, font loading, document language → [typography](docs/decisions/typography.md)
