# MC Dev Store — component usage

MC Dev Store is a **dark-first** design system (zero-fee Minecraft-dev marketplace). Public pages target non-developer buyers: modern, minimalist, friendly — never a developer/terminal aesthetic.

## Setup & wrapping
- **No provider needed.** Components are self-contained; there is no theme/context wrapper to mount.
- **Render on the dark base.** Every component uses light "ink" text designed for the `#101010` background. Put your page/section on `bg-bg` (or `#101010`); on a white background the text is invisible.
- Tokens and fonts arrive through `styles.css` (which `@import`s `_ds_bundle.css`). Brand fonts (Bricolage Grotesque, Hanken Grotesk, Space Mono) load from there — no extra font setup.

## Styling idiom — Tailwind v4 utility classes
Style your own layout/glue with these brand utilities (defined in `_ds_bundle.css`). Use them; don't invent new color names.

| Purpose | Classes |
|---|---|
| Surfaces | `bg-bg` (page `#101010`), `bg-surface`, `bg-surface-raised` |
| Text (ink) | `text-ink` (primary), `text-ink-muted` (secondary), `text-ink-faint` (labels) |
| Brand green | `bg-grove-500` (primary), `text-grove-300`, `border-grove-700` (ramp `grove-50…800`) |
| Lime accent | `text-lime` / `bg-lime` — a signal, use sparingly (one highlight per view) |
| Borders | `border-line` (hairline), `border-line-strong` |
| Type | `font-display` (Bricolage, headings), `font-body` (Hanken), `font-mono` (Space Mono — metadata/labels only, never a "terminal" look) |
| Radius | `rounded-md` … `rounded-3xl`, `rounded-full` (pills for buttons/badges) |

Underlying CSS variables exist too when you need raw values: `--color-bg`, `--color-surface`, `--color-grove-500`, `--color-lime`, `--color-ink`, `--color-ink-muted`, `--font-display`.

## Where the truth lives
- Styling source: `_ds_bundle.css` (tokens + every utility) — read it before styling.
- Per-component API and usage: each component's `.d.ts` (`<Name>Props`) and `.prompt.md`.

## Components (7)
`Button` (variant: primary/outline/ghost/white, size: sm/md/lg; pass `href` to render an anchor), `Badge` (mono tag/status pill), `TierBadge` (verification tier: trusted/proven/expert — earned, never a raw color), `PriceTag` (formats USD; `0` renders "Free" in lime), `SectionHeading` (display heading + optional description + action link), `EmptyState` (honest first-run state; takes a lucide-style `icon`, `title`, `body`, optional `action`), `Container` (centered max-width column with the brand gutter).

## Idiomatic snippet
```tsx
import { SectionHeading, Container, Button, PriceTag } from 'mcdev-store';

<div className="bg-bg py-16">
  <Container>
    <SectionHeading
      title="Fresh on the marketplace"
      description="New plugins, mods, and models from verified creators."
      action={{ label: 'Browse all', href: '/browse' }}
    />
    <div className="mt-6 flex items-center gap-4">
      <Button variant="primary">Get plugin</Button>
      <PriceTag price={9} />
    </div>
  </Container>
</div>
```
