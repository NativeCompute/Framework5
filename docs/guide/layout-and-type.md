# Layout, typography and icons

Everything on this page lives in `framework5/base.css`, which also holds the
reset and the concentric helper (`.f5-nest`, see
[Design language](design-language.md#concentric-corners)).

## Page structure

| Class | What it does |
| --- | --- |
| `.f5-page` | on `<body>`: top padding (with room for the "Built on Framework5" notice) and bottom padding that clears the floating navbar and the device's safe area |
| `.f5-container` | centred, max `--f5-container` (1200px) plus gutters |
| `.f5-skip-link` | "Skip to content" link, visible only on keyboard focus |

```html
<body class="f5-page">
  <a class="f5-skip-link" href="#main">Skip to content</a>
  <div class="f5-container"><main id="main">…</main></div>
  <nav class="f5-navbar" aria-label="Primary">…</nav>
</body>
```

## Stacks, rows and grids

| Class | What it does |
| --- | --- |
| `.f5-stack` | vertical flex, gap 16 |
| `.f5-row` | horizontal flex, wraps, centred, gap 12 |
| `.f5-spread` | add to a row: `justify-content: space-between` |
| `.f5-gap-1` … `.f5-gap-8` | set the gap of a stack, row or grid to `--f5-space-N` |
| `.f5-grid` | CSS grid of `--f5-cols` equal columns (default 1), gap 16 |
| `.f5-grid--2` / `--3` / `--4` | 2, 3 or 4 columns, collapsing at lg and md |
| `.f5-grid--auto` | as many columns as fit at `--f5-min` (default 260px) |
| `.f5-span-2` / `.f5-span-full` | span two columns / the whole row |

```html
<div class="f5-grid f5-grid--3 f5-gap-5">
  <section class="f5-widget">…</section>
  <section class="f5-widget f5-span-2">…</section>
</div>
```

## Typography

Body text is Urbanist 18px, line-height 1.55. Headings are tight
(line-height 1.05) with slight negative tracking.

| Class | Size | Use |
| --- | --- | --- |
| `.f5-display` | `--f5-fs-5xl` (48 → 88) | hero headline, one per page |
| `.f5-h1` | `--f5-fs-4xl` (40 → 64) | page title |
| `.f5-h2` | `--f5-fs-3xl` (34 → 48) | section |
| `.f5-h3` | `--f5-fs-2xl` (28 → 36) | sub-section |
| `.f5-h4` | `--f5-fs-lg` (22) | small heading |
| `.f5-lead` | `--f5-fs-lg` | intro paragraph |
| `.f5-body` | `--f5-fs-md` (18) | body |
| `.f5-small` | `--f5-fs-sm` (15), Questrial | secondary text |
| `.f5-caption` | `--f5-fs-xs` (13), Questrial | captions |
| `.f5-eyebrow` | 13, Numans, uppercase, tracked | label above a heading |
| `.f5-muted` | `--f5-text-2` | secondary colour |
| `.f5-subtle` | `--f5-text-3` | tertiary colour |
| `.f5-num` | tabular figures | numbers that line up |
| `.f5-prose` | max width `--f5-measure` (68ch), 1em between blocks | basic reading text; see [Content](components/content.md) for the full long-form styles |

Fonts are self-hosted in `framework5/fonts/` (`dist/fonts/` in the bundle):
Urbanist (variable, 300 to 900), Questrial, Numans, under the SIL Open Font
License 1.1.

## Icons

Framework5 uses **Material Symbols Rounded**, filled by default, self-hosted
as a variable font (weight 400 to 700, optical size 20 to 48, fill 0 to 1)
under the Apache License 2.0. Write the icon's name as text:

```html
<span class="f5-icon" aria-hidden="true">home</span>
```

| Class / property | Effect |
| --- | --- |
| `.f5-icon` | 24px, filled, weight 500 |
| `.f5-icon--sm` / `--lg` / `--xl` | 18 / 32 / 48px |
| `.f5-icon--outline` | not filled (`FILL 0`) |
| `--f5-icon-size` | any size |
| `--f5-icon-fill` | 1 filled, 0 outline |
| `--f5-icon-wght` | weight 400 to 700 |

Find names at [fonts.google.com/icons](https://fonts.google.com/icons) (style
"Rounded"). Use the common meaning of an icon (`home`, `search`, `settings`,
`person`, `delete`…). Icons are decoration for screen readers: add
`aria-hidden="true"` and give the control a text label or `aria-label`.

The icon font is about 3 MB because it holds every icon. Browsers only
download it when a page uses `.f5-icon`, and cache it after that. If you need a
smaller file for production, subset it to the names you use (for example with
`pyftsubset` and `--text` set to your icon names, keeping ligatures).

## Glass

`.f5-glass` gives any element the floating-glass look: translucent body,
backdrop blur, faint line, highlight and float shadow. Only for things that
float over the page.

## Accessibility helpers

| Class | What it does |
| --- | --- |
| `.f5-visually-hidden` | hidden on screen, read by screen readers (visible when focused) |
| `.f5-skip-link` | skip link, appears on focus |

Every interactive element gets the accent focus ring (`--f5-focus-ring`) on
`:focus-visible`. `base.css` also turns animations and transitions off under
`prefers-reduced-motion: reduce`. See [Accessibility and motion](accessibility.md).
