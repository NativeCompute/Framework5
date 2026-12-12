# Tokens

Every design value is a CSS custom property in `framework5/tokens.css`, set
on `:root`. Use the tokens in your own CSS instead of raw values, so your
additions follow the theme and stay on the scales.

```css
.my-card {
  background: var(--f5-surface-1);
  border-radius: var(--f5-radius-xl);
  padding: var(--f5-space-5);
  transition: background var(--f5-dur) var(--f5-ease);
}
```

Component-level tokens (for example `--f5-chart-n1`, `--f5-loader-u`,
`--f5-bg-strength`) are documented on their component's page.

## Surfaces

| Token | Value | Use |
| --- | --- | --- |
| `--f5-bg` | `#0f0f11` | page background |
| `--f5-surface-1` | `#1a1a1d` | widget outer shell |
| `--f5-surface-inset` | `#121214` | the darker inset inside a widget |
| `--f5-surface-2` | `#26262a` | default buttons, inputs, raised bits, popup panels |
| `--f5-surface-3` | `#333338` | hover, button icon circles |
| `--f5-surface-4` | `#404046` | pressed, hover on surface-3 |
| `--f5-line` | `rgba(255,255,255,.07)` | hairlines |
| `--f5-line-strong` | `rgba(255,255,255,.14)` | stronger hairlines |
| `--f5-tooltip-bg` / `--f5-tooltip-text` | `#f4f4f5` / `#111113` | the light tooltip pill |
| `--f5-scrim` | `rgba(6,6,8,.62)` | behind modals, sheets and the loading overlay |

## Text

| Token | Value | Contrast on `--f5-bg` |
| --- | --- | --- |
| `--f5-text` | `#f4f4f5` | 17.4 |
| `--f5-text-2` | `#a3a3ab` | 7.6 (secondary) |
| `--f5-text-3` | `#8a8a94` | 5.6 (tertiary, still ≥ 4.5 on bg and surface-1) |
| `--f5-text-disabled` | `#5c5c64` | disabled only (exempt from contrast rules) |

## Status

Muted, so they never compete with the accent. Each has an opaque soft tint.

| Token | Value |
| --- | --- |
| `--f5-success` / `--f5-success-soft` | `#4cc38a` / 22% mixed into surface-1 |
| `--f5-danger` / `--f5-danger-soft` | `#ff6369` / 22% mixed into surface-1 |
| `--f5-warning` / `--f5-warning-soft` | `#e8b04a` / 22% mixed into surface-1 |

## Accent

Set per theme by `<html data-f5-accent="orange|lime|blue|pink|yellow">`.

| Token | Meaning |
| --- | --- |
| `--f5-accent` | the one attention colour |
| `--f5-accent-2` | clearly lighter accent (62% accent + white): the icon circle on a primary button |
| `--f5-on-accent` | dark text and icons on the accent |
| `--f5-accent-soft` | opaque tint: 20% accent mixed into surface-1 |
| `--f5-accent-rgb` | the accent as `R G B`, for the rare custom alpha: `rgb(var(--f5-accent-rgb) / .3)` |

A custom theme sets all five:

```css
:root[data-f5-accent="teal"] {
  --f5-accent: #2ee6c5;
  --f5-accent-2: color-mix(in oklab, var(--f5-accent) 62%, #fff);
  --f5-on-accent: #07120f;
  --f5-accent-soft: color-mix(in oklab, var(--f5-accent) 20%, var(--f5-surface-1));
  --f5-accent-rgb: 46 230 197;
}
```

Check `--f5-on-accent` against the accent for at least 4.5:1 contrast.

## Glass

For floating elements only (navbar, toasts, action bar, glass widgets).

| Token | Value |
| --- | --- |
| `--f5-glass-bg` | `rgba(30,30,34,.62)` |
| `--f5-glass-bg-strong` | `rgba(30,30,34,.78)` (sheets) |
| `--f5-glass-bg-solid` | `#1e1e22` (no backdrop-filter, or reduced transparency) |
| `--f5-glass-blur` / `--f5-glass-saturate` | `20px` / `160%` |
| `--f5-glass-filter` | `blur(…) saturate(…)` from the two above |
| `--f5-glass-line` | `rgba(255,255,255,.10)` |
| `--f5-glass-highlight` | `inset 0 1px 0 rgba(255,255,255,.06)` |

## Shadows

Dark UIs use borders first; shadows are for floating layers.

| Token | Use |
| --- | --- |
| `--f5-shadow-1` | a hint of lift |
| `--f5-shadow-2` | raised cards and panels |
| `--f5-shadow-float` | floating layers: navbar, toasts, popups, dialogs |

## Radius and the concentric defaults

| Token | Value |
| --- | --- |
| `--f5-radius-xs` / `-sm` / `-md` / `-lg` | 6 / 10 / 16 / 24px |
| `--f5-radius-xl` | 32px (widgets) |
| `--f5-radius-2xl` | 40px |
| `--f5-radius-pill` | 999px |
| `--f5-widget-r` | widget shell radius (= xl, 32) |
| `--f5-widget-p` | shell to inset gap (8), so the inset is 24 |
| `--f5-widget-p-nested` | the gap in a nested widget (6) |
| `--f5-widget-head-pt` / `-pb` | 16 above a widget title, 14 below it |
| `--f5-widget-body-p` | the inset's padding (24) |
| `--f5-widget-band-gap` | breathing gap of a widget band (16) |
| `--f5-widget-band-sm` / `-md` / `-lg` | side band widths 144 / 200 / 280 |
| `--f5-widget-foot-sm` / `-md` / `-lg` | foot heights 56 / 96 / 160 |
| `--f5-widget-media-h` | side media bands on phones (160) |

The concentric mechanism itself (`--f5-r`, `--f5-p`, `--f5-inner-r`,
`--f5-child-r`, `.f5-nest`) is explained in
[Design language](design-language.md#concentric-corners).

## Typography

| Token | Value |
| --- | --- |
| `--f5-font` | Urbanist, then the system UI stack |
| `--f5-font-display` | = `--f5-font` |
| `--f5-font-ui` | Questrial (small UI text: captions, labels, navbar labels) |
| `--f5-font-eyebrow` | Numans (uppercase, tracked eyebrows) |
| `--f5-font-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` |
| `--f5-font-icon` | `"Material Symbols Rounded"` |

Size scale (the top sizes are fluid with `clamp()`):

| Token | Size |
| --- | --- |
| `--f5-fs-xs` | 13px |
| `--f5-fs-sm` | 15px |
| `--f5-fs-md` | 18px (body) |
| `--f5-fs-lg` | 22px |
| `--f5-fs-xl` | 24 → 28px |
| `--f5-fs-2xl` | 28 → 36px |
| `--f5-fs-3xl` | 34 → 48px |
| `--f5-fs-4xl` | 40 → 64px |
| `--f5-fs-5xl` | 48 → 88px |

Weights `--f5-fw-regular` 400, `-medium` 500, `-semibold` 600, `-bold` 700,
`-black` 800. Line heights `--f5-lh-body` 1.55, `--f5-lh-snug` 1.3,
`--f5-lh-tight` 1.05. Tracking `--f5-tracking-tight` −0.025em,
`--f5-tracking-snug` −0.01em, `--f5-tracking-wide` 0.14em. Reading width
`--f5-measure` 68ch.

## Spacing

A 4/8px rhythm. Don't invent values in between.

| Token | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--f5-space-N` | 4 | 8 | 12 | 16 | 24 | 32 | 48 | 64 | 96 | 128 |

Typical use: label to input 8, field to field 16, widget to widget 24 to 32,
section to section 48 to 64.

## Layout

| Token | Value |
| --- | --- |
| `--f5-container` | 1200px content width |
| `--f5-gutter` | `clamp(16px, 4vw, 32px)` side padding |
| `--f5-navbar-gap` | 20px between the navbar and the viewport bottom |
| `--f5-navbar-h` | 64px resting navbar height; floating things stack above it |
| `--f5-navbar-clearance` | 120px bottom padding of `.f5-page` |
| `--f5-hit` | 44px minimum hit area |

## "Built on Framework5" notice

| Token | Value |
| --- | --- |
| `--f5-credit-h` | 36px pill height |
| `--f5-credit-logo-h` | 15px logo height |
| `--f5-credit-top` | 16px from the top of the page |
| `--f5-credit-space` | the room it takes at the top (`.f5-page` uses it as its top padding) |
| `--f5-credit-logo` | the white cut lockup as a data URI |

Turn the notice off with `<html data-f5-credit="off">`; see
[Getting started](getting-started.md#the-built-on-framework5-notice).

## Breakpoints

| Token | Value |
| --- | --- |
| `--f5-bp-xs` | 420px |
| `--f5-bp-sm` | 480px |
| `--f5-bp-md` | 640px |
| `--f5-bp-lg` | 1024px |
| `--f5-bp-xl` | 1280px |

See [Breakpoints and responsive](responsive.md).

## Motion

| Token | Value |
| --- | --- |
| `--f5-dur-fast` | 120ms (feedback: hover, press) |
| `--f5-dur` | 200ms (default) |
| `--f5-dur-slow` | 320ms (larger moves, dialogs) |
| `--f5-ease` | `cubic-bezier(.2,.8,.2,1)` |
| `--f5-ease-in-out` | `cubic-bezier(.65,0,.35,1)` |

## Focus

| Token | Value |
| --- | --- |
| `--f5-focus-width` / `--f5-focus-offset` | 2px / 3px |
| `--f5-focus-ring` | a page-coloured gap, then a 2px accent ring (box-shadow) |
| `--f5-ring` | separator ring colour (avatar groups) |

## Z-index

| Token | Value | Layer |
| --- | --- | --- |
| `--f5-z-header` | 50 | action bar |
| `--f5-z-navbar` | 60 | navbar |
| `--f5-z-overlay` | 80 | overlays, loading |
| `--f5-z-modal` | 90 | modals |
| `--f5-z-toast` | 100 | toasts |

Menus, popovers, tooltips and dialogs live in the browser's top layer, so they
never need a z-index.

## Carve and round-mask geometry

Generated by `tools/build-carve.py`; don't edit by hand. All values are
fractions of the pill height `h`, so the carve looks identical at every size.

| Token | Meaning |
| --- | --- |
| `--f5-carve-start` / `-end` | SVG mask of the carved end (icon at start or end) |
| `--f5-carve-line-start` / `-end` | the hairline band that follows the carved outline |
| `--f5-carve-gap` | ring width (0.09 h) |
| `--f5-carve-line-w` | hairline width (0.02 h) |
| `--f5-carve-solid`, `--f5-carve-tile` | where the body becomes solid, mask tile width |
| `--f5-carve-fx`, `-tx`, `-ty`, `-rn`, `-f`, `-kx`, `-ky` | vector outline points for `clip-path: shape()` |
| `--f5-round-mask`, `--f5-round-edge` | the icon-circle mask and its edge ramp (about one device pixel; narrower on dense screens) |
