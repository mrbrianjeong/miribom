# Design

Where design work starts. Decision contracts in `docs/decisions/` own every
rule; this file holds values and points at the contract that owns each element.

## Values

Source: `app/globals.css`. Update this section when that source changes.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `oklch(1 0 0)` | `oklch(0.145 0 0)` |
| `foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` |
| `card` | `oklch(1 0 0)` | `oklch(0.205 0 0)` |
| `primary` | `oklch(0.205 0 0)` | `oklch(0.922 0 0)` |
| `primary-foreground` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` |
| `secondary` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` |
| `muted` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` |
| `muted-foreground` | `oklch(0.556 0 0)` | `oklch(0.708 0 0)` |
| `accent` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` |
| `destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `border` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10%)` |

Text roles: `font-sans` and `font-heading` = Pretendard Variable, `font-mono` = Geist Mono.
Radius and spacing: `--radius` = `0.625rem`; spacing follows the Tailwind scale.

## Components

Source: `components/ui`. Update this section when it changes.

- `Button`
- `Card`
- `Input`
- `Label`

## Rejected patterns

- Rebuilding Button, Field, Card, Dialog and other stock UI as custom markup → [ui-composition](docs/decisions/ui-composition.md)
- Per-screen arbitrary colors instead of semantic tokens → [ui-composition](docs/decisions/ui-composition.md)
- Latin-first fonts (Inter, Geist) for body text → [typography](docs/decisions/typography.md)
- Loading Pretendard as a single full woff2 file → [typography](docs/decisions/typography.md)

## Map

- Components, variants, page shell, layout, and loading/empty/error states → [ui-composition](docs/decisions/ui-composition.md)
- Body and heading font, font loading, document language → [typography](docs/decisions/typography.md)
