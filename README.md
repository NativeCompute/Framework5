# Framework5

A dark-mode-first CSS design framework for building websites fast. Plain CSS
and optional, dependency-free JavaScript. Fonts and icons are self-hosted.

```html
<html data-f5-accent="orange">  <!-- orange · lime · blue · pink · yellow -->
<link rel="stylesheet" href="dist/framework5.min.css">
<script src="dist/framework5.min.js" defer></script>
```

Pages show a small "Built on Framework5" notice at the top middle by default; add
`data-f5-credit="off"` to `<html>` (or call `F5.credit(false)`) to turn it off.

```sh
npm install framework5
```

```js
import 'framework5/css';
import 'framework5/js';
```

Works in Chrome/Edge 135+, Safari 18.4+ and Firefox 148+, and degrades
gracefully a year or two further back ([browser support](docs/guide/browser-support.md)).
Changes: [CHANGELOG.md](CHANGELOG.md).

Or copy `dist/` (keep `fonts/` next to the CSS). To load only what a page uses,
start with `framework5/core` and add `framework5/components/<name>.css` / `.js`;
see [Getting started](docs/guide/getting-started.md#install).

**Documentation: [docs/guide/](docs/guide/README.md)**: getting started, principles,
tokens, breakpoints, every component, the JavaScript and event API, backgrounds,
the logo, and how to build and test. Agents: start with
[docs/guide/quick-reference.md](docs/guide/quick-reference.md) (also `AGENTS.md`, `llms.txt`).

## What's in it

- **Very dark gray background, near-white text, one accent** that marks the single thing each view wants you to see.
- **Concentric corners everywhere**: a nested shape's radius is the outer radius minus the gap, so both corners share a center.
- **Widgets**: a big rounded shell with a darker inset inside; a titled widget leaves room up top in the shell for the title.
- **Pill buttons** with a slightly lighter circle on the left or right that holds the icon.
- **Floating glass bottom navbar**: icons only; hovering an item grows the bar upward and shows that page's name.
- **Background presets**: subtle abstract backdrops (`data-f5-bg="halftone"` and five more), neutral or accent.
- **Big type** in Urbanist, with Questrial for small UI text and Numans for eyebrows. Rounded, filled Material Symbols icons.
- Every rule is grounded in the [Laws of UX](docs/guide/laws-of-ux.md); the short rulebook is [principles.md](docs/guide/principles.md).

## Look around

| Page | What |
| --- | --- |
| `docs/foundations.html` | colors, accents, type scale, spacing, radii, concentric demo |
| `docs/components.html` | every component and variant |
| `docs/charts.html` | charts: line/area, columns, donut, rings, sparklines, bar lists, meters (`framework5/charts.js`) |
| `docs/navigation.html` | breadcrumbs (top-right carved pill) and pagination (`framework5/navigation.js`) |
| `docs/behaviour.html` | toasts from code (`F5.toast`) and the shared `f5:` event API (`events.js`, `toast.js`) |
| `docs/content.html` | prose, code blocks with copy, quotes, pull quotes, figures, video |
| `docs/backgrounds.html` | background presets: halftone, concentric, waves, orbits, dots, aurora |
| `mockups/landing.html` · `blog.html` · `dashboard.html` · `settings.html` | example pages |
| `docs/states.html` · `docs/overlays.html` | loading, empty and error states · dialogs, drawers, popovers, tooltips, accordions |
| `screenshots/` | renders of the mockups |

`npm run build` writes the bundle to `dist/`; `npm test` runs the static and browser tests. `docs/SPEC.md` is the build contract and `docs/coordination.md` is the decision log from building it.

## License

MIT, see [LICENSE](LICENSE). The bundled fonts keep their own licences (SIL OFL 1.1 for Urbanist, Questrial and Numans; Apache 2.0 for Material Symbols), included next to the fonts.
