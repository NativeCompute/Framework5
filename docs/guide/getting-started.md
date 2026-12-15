# Getting started

Framework5 is plain CSS with optional, dependency-free JavaScript. You can use
it in two ways:

- **The bundle** (`dist/`): one stylesheet, one script and a `fonts/` folder.
  Best for using Framework5 in a site.
- **The sources** (`framework5/`): fifteen stylesheets pulled in by one
  `framework5.css`, and ten small scripts you load one by one. Best for working
  on Framework5 itself, or for loading only the scripts a page needs.

Both are self-contained. Fonts and icons are served from your own site; nothing
loads from Google or any other third party.

## Install

From npm:

```sh
npm install framework5
```

Or copy the `dist/` folder into your site, or install straight from the
repository with `npm install github:NativeCompute/Framework5`.

The package exports:

| Import path | File |
| --- | --- |
| `framework5/css` | `dist/framework5.css`: everything, one stylesheet |
| `framework5/css/min` | `dist/framework5.min.css` |
| `framework5/css/layered` | `dist/framework5.layered.css`: the same inside `@layer framework5` (`/min` too); see [below](#with-other-css) |
| `framework5/js` | `dist/framework5.js`: every script, one file |
| `framework5/js/min` | `dist/framework5.min.js` |
| `framework5/core` | `dist/framework5.core.css`: fonts, tokens, base styles and the credit notice |
| `framework5/core/min` | `dist/framework5.core.min.css` |
| `framework5/components/<name>.css` | one component stylesheet (`.min.css` too) |
| `framework5/components/<name>.js` | one script (`.min.js` too) |
| `framework5/fonts/*` | `dist/fonts/*` |
| `framework5/dist/*` | anything in `dist/` |
| `framework5/brand/*` | the logo files (`brand/final/`) |

Keep `fonts/` next to the stylesheet: the CSS refers to `fonts/<name>.woff2`.
Bundlers such as Vite and webpack follow those links and copy the fonts for you.

### With a bundler

```js
import 'framework5/css';   // or 'framework5/css/min'
import 'framework5/js';    // side effects only: sets up window.F5 and every component
```

### From a CDN

The package is plain files, so any npm CDN serves it:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/framework5@0.1/dist/framework5.min.css">
<script src="https://cdn.jsdelivr.net/npm/framework5@0.1/dist/framework5.min.js" defer></script>
```

Self-host when you can: the point of the bundled fonts is that nothing loads
from a third party.

### With other CSS

If the site has its own CSS or a utility framework such as Tailwind, use the
layered build. Everything in it sits in `@layer framework5`, so any CSS that
isn't in a layer, or is in a layer declared later, wins without `!important`:

```js
import 'framework5/css/layered';
```

With Tailwind v4, declare the order once so Tailwind's utilities can override
Framework5 but its reset can't: `@layer theme, base, framework5, components, utilities;`

### Smaller icon font

The bundled icon font holds every Material Symbols icon (about 3 MB). For a
site, build one with only the icons it uses:

```sh
npx framework5-icons src/ --out static/fonts     # scans your files for icon names
npx framework5-icons --icons home,search --out static/fonts
```

It writes `material-symbols-rounded-subset.woff2` (around 100 KB for 130
icons) and `framework5-icons.css`; link that stylesheet after Framework5's.
The icons Framework5's own scripts use are always included. Run it again when
you add icons. It asks Google Fonts for the subset at build time; the site
serves the file itself.

### Only the components a page uses

`framework5/core` is what every page needs: the fonts, tokens, base styles and
the "Built on Framework5" notice. Add component stylesheets after it, in this
order (skip the ones you don't use):

`components`, `menu`, `forms`, `overlays`, `table`, `states`, `backgrounds`,
`charts`, `navigation`, `toast`, `content`

`components.css` holds the everyday pieces (buttons, widgets, navbar, fields,
tabs and more), so nearly every page wants it.

```js
import 'framework5/core';
import 'framework5/components/components.css';
import 'framework5/components/table.css';

import 'framework5/components/events.js';      // always first
import 'framework5/components/shape.js';       // carved outlines in older browsers
import 'framework5/components/framework5.js';
import 'framework5/components/table.js';
```

Scripts go in the order listed under [Using the sources instead](#using-the-sources-instead)
(`events.js` first, `menu.js` before `forms.js` and `overlays.js`).

## The smallest page

```html
<!doctype html>
<html lang="en" data-f5-accent="orange">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Overview</title>
  <link rel="stylesheet" href="framework5/framework5.min.css">
  <script src="framework5/framework5.min.js" defer></script>
</head>
<body class="f5-page">
  <a class="f5-skip-link" href="#main">Skip to content</a>

  <div class="f5-container">
    <main id="main" class="f5-stack f5-gap-6">
      <h1 class="f5-h1">Overview</h1>

      <section class="f5-widget">
        <header class="f5-widget__head"><h2 class="f5-widget__title">Revenue</h2></header>
        <div class="f5-widget__body">…</div>
      </section>
    </main>
  </div>

  <nav class="f5-navbar" aria-label="Primary">
    <a class="f5-navbar__item" href="/" aria-current="page">
      <span class="f5-navbar__label">Home</span>
      <span class="f5-icon" aria-hidden="true">home</span>
    </a>
    <a class="f5-navbar__item" href="/settings">
      <span class="f5-navbar__label">Settings</span>
      <span class="f5-icon" aria-hidden="true">settings</span>
    </a>
  </nav>
</body>
</html>
```

What each part does:

- The page shows a "Built on Framework5" notice at the top middle by default
  ([turn it off](#the-built-on-framework5-notice) with `data-f5-credit="off"`).

- `data-f5-accent` on `<html>` picks the accent theme: `orange` (default),
  `lime`, `blue`, `pink` or `yellow`. One accent per page.
- `.f5-page` adds top padding and enough bottom padding to clear the floating
  navbar (`--f5-navbar-clearance`, plus the device's safe area).
- `.f5-container` centres content at `--f5-container` (1200px) with fluid side
  gutters.
- The navbar is the only navigation. Never put a header, top bar or anything
  else pinned to the top of the page (see [Principles](principles.md)).

## The "Built on Framework5" notice

By default every page shows a small, neutral "Built on Framework5" pill with
the Framework5 logo at the top middle. It sits in the page's top padding
(`.f5-page` makes room for it) and scrolls away with the page, so nothing is
pinned to the top. To turn it off:

```html
<html data-f5-accent="orange" data-f5-credit="off">
```

or from JavaScript: `F5.credit(false)` (and `F5.credit(true)` to bring it
back; `F5.credit()` tells you whether it shows). It is hidden when printing.
Pages that don't use `.f5-page` should leave room at the top themselves
(`padding-top: var(--f5-credit-space)`), or turn the notice off.

## Using the sources instead

Link the one stylesheet; it imports the rest in the right order, fonts first:

```html
<link rel="stylesheet" href="framework5/framework5.css">
```

Load only the scripts the page uses, all with `defer`, always `events.js`
first and the rest in this order:

```html
<script src="framework5/events.js" defer></script>      <!-- window.F5: events, announce, breakpoints -->
<script src="framework5/shape.js" defer></script>       <!-- carved outlines in browsers without CSS shape() -->
<script src="framework5/framework5.js" defer></script>  <!-- tabs, dialogs, unsaved-changes guard, navbar states -->
<script src="framework5/menu.js" defer></script>        <!-- popup menus (forms, overlays need it) -->
<script src="framework5/forms.js" defer></script>       <!-- searchable select, date picker, slider, upload -->
<script src="framework5/overlays.js" defer></script>    <!-- dialog animation, alert dialogs, drawers, popovers, tooltips, accordions -->
<script src="framework5/table.js" defer></script>       <!-- sortable, selectable tables -->
<script src="framework5/navigation.js" defer></script>  <!-- pagination builder -->
<script src="framework5/charts.js" defer></script>      <!-- SVG charts and sparklines -->
<script src="framework5/toast.js" defer></script>       <!-- F5.toast -->
<script src="framework5/content.js" defer></script>     <!-- code blocks (lines, copy), video posters -->
```

`dist/framework5.js` is exactly these files concatenated in this order.

## Without JavaScript

Every component is styled by CSS alone, and pages stay usable without any
script. JavaScript adds behaviour that CSS can't: the menu melt, keyboard
handling, sorting, the unsaved-changes guard, charts, toasts from code. Each
component page says which script it needs and what works without it.
In browsers older than the [supported versions](browser-support.md), carved
shapes need `shape.js` to look exactly right; without it they fall back to
plain rounded shapes.

## Pick an accent

```html
<html data-f5-accent="lime">
```

| Theme | `--f5-accent` | Text on accent |
| --- | --- | --- |
| `orange` (default) | `#ff6b1a` | `#111113` (contrast 6.6) |
| `lime` | `#9dff3a` | `#111113` (15.1) |
| `blue` | `#4d9fff` | `#0b0f17` (6.9) |
| `pink` | `#ff4fa3` | `#140a10` (6.2) |
| `yellow` | `#ffd60a` | `#111113` (13.4) |

You can switch at runtime with `document.documentElement.dataset.f5Accent = 'blue'`.
To add your own theme, set the five accent tokens (see [Tokens](tokens.md#accent))
under your own `[data-f5-accent="…"]` selector.

## Next steps

- Read the [Principles](principles.md) once. They are short and every
  component follows them.
- Learn the [design language](design-language.md): it explains why everything
  looks the way it does, so your own additions fit in.
- Browse the [components](README.md#components).
