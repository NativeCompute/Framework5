# Build, test and tools

## Layout of the repository

| Path | What |
| --- | --- |
| `framework5/` | the sources: 15 stylesheets, 10 scripts, `fonts/` |
| `dist/` | the built bundle (committed, so it can be used straight from Git) |
| `docs/guide/` | this guide |
| `docs/*.html` | live showcases of every component |
| `docs/SPEC.md` | the build contract the components were made against |
| `docs/coordination.md` | the decision log from building Framework5 |
| `mockups/` | example pages: landing, blog, dashboard, settings, error |
| `brand/` | the logo and its exploration |
| `screenshots/` | renders of the mockups and zoomed close-ups |
| `tests/` | static and browser tests |
| `tools/` | the build, font fetcher and geometry generators |

## Setup

```sh
npm ci            # esbuild and Playwright
npx playwright install chromium   # once, if Chromium isn't installed yet
```

## Build

```sh
npm run build
```

`tools/build.mjs` writes:

| File | What |
| --- | --- |
| `dist/framework5.css` | every stylesheet in `framework5.css` order, fonts first |
| `dist/framework5.min.css` | the same, minified |
| `dist/framework5.layered.css` | the same inside `@layer framework5` (`.min.css` too) |
| `dist/framework5.js` | every script in load order (`events.js` first) |
| `dist/framework5.min.js` | the same, minified |
| `dist/fonts/` | the fonts and their licences |
| `dist/framework5.core.css` | fonts, tokens, base and the credit notice (`.min.css` too) |
| `dist/components/` | one file per component stylesheet and per script, plain and minified |

`node tools/build.mjs --check` fails if `dist/` doesn't match the sources.
Run the build and commit `dist/` with every change to `framework5/`.

## Tests

```sh
npm test               # build, then every test
npm run test:static    # no browser: fast
npm run test:browser   # Playwright + Chromium
npm run test:webkit    # the browser checks in WebKit (Safari's engine)
npm run test:firefox   # ... and in Firefox
```

`F5_BROWSER=webkit|firefox` picks the engine for `tests/browser.test.mjs`
(install it first: `npx playwright install webkit firefox`).

**Static checks** (`tests/static.test.mjs`):

- the breakpoint tokens exist and ascend, every media query uses one, and
  `events.js`'s fallback values match `tokens.css`;
- nothing loads from a third-party host (no Google Fonts, no CDN);
- the self-hosted fonts and their licences are present;
- `framework5.css` imports every stylesheet once, fonts and tokens first;
- the bundle includes every script, `events.js` first;
- every script parses;
- pages load `events.js` first and scripts in bundle order;
- local links in pages and in this guide point at files that exist;
- every class and token named in the guide (and `AGENTS.md`) exists;
- every custom property used without a fallback is defined;
- `dist/` is up to date, with no stale files in `dist/components/`;
- every carved outline is written as `--f5-shape: shape(…)` plus its
  `clip-path: var(--f5-shape…)`, so `shape.js` can redraw it;
- `F5.version` matches `package.json`;
- every export in `package.json` points at a file `npm pack` would publish,
  and `dist/framework5.core.css` keeps the credit notice on.

**Browser checks** (`tests/browser.test.mjs`, served from a local server):

- every docs page and mockup loads with no errors, no console errors, no
  request to another host, and with Urbanist and the icon font loaded;
- no mockup overflows horizontally at 375px;
- icons render as glyphs, not ligature text;
- the `F5` event API: `on`, `once`, `off`, `emit`, delegated selectors,
  cancelable events;
- breakpoints in CSS and JS agree;
- menus fire `f5:open`, `f5:select` and `f5:close` once each;
- table sorting reorders rows, and selection morphs the navbar once;
- dialogs fire `f5:open`, a cancelable `f5:beforeclose` and one `f5:close`;
- at most three toasts are on screen;
- editing a guarded form morphs the navbar into the save prompt;
- the bundle, and core plus every file in `dist/components/`, style a page exactly like the sources;
- the "Built on Framework5" notice shows centred by default, leaves room for
  content, and turns off with `data-f5-credit="off"` / `F5.credit(false)`;
- a page built only from the guide's markup (`tests/fixtures/guide-example.html`)
  works: menu, date picker, save prompt, table selection, bulk action, dialog and toast;
- with `shape()` hidden from the CSS (an older browser), `shape.js` draws the
  error states, alerts, slider, upload rows, quotes and accordions exactly like
  the native outlines, and without `shape.js` they fall back to plain shapes;
- the layered build applies, and unlayered app CSS overrides it.

CI (`.github/workflows/test.yml`) runs the build check and every test on each
pull request and on `main`, then the browser checks again in WebKit and Firefox.

## Fonts

`tools/fetch-fonts.py` downloads Urbanist, Questrial, Numans and Material
Symbols Rounded from Google Fonts into `framework5/fonts/`, writes
`fonts.css` with local `@font-face` rules and fetches the licences. Run it to
update the fonts, then `npm run build`. The icon font gets
`font-display: block` (icons are ligatures: `swap` would show their names as
words while loading). `tools/subset-icons.mjs` is the `framework5-icons`
command sites use to build a smaller icon font
([Getting started](getting-started.md#smaller-icon-font)).

## Geometry generators

Some shapes are solved numerically and written into the CSS. Edit the script,
not the generated CSS. Every `clip-path: shape(…)` is written as
`--f5-shape: shape(…); clip-path: var(--f5-shape-before, var(--f5-shape))`
(`-after` on `::after`, plain `var(--f5-shape)` on the element itself), so
`shape.js` can read it in browsers that don't support `shape()`.

| Script | Generates |
| --- | --- |
| `tools/build-carve.py` | the `--f5-carve-*` tokens: the carved pill end, its fillets and hairline |
| `tools/build-loader.py` | the loader's melted circle + pill outline |
| `tools/build-errors.py` | the warning, critical and empty state outlines (between markers in `components.css`) |
| `tools/build-backgrounds.py` | `framework5/backgrounds.css` |
| `tools/build-credit.py` | `framework5/credit.css`, the "Built on Framework5" notice |
| `tools/build-logos.py`, `tools/build-logo-type.py` | the logo concepts and the final logo files |

## Viewing the pages

```sh
npm run serve      # http://localhost:8080/docs/components.html
```

Browsers block some features on `file://` pages (font loading and mask images
from files), so use a local server.

## Publishing to npm

The package is `framework5` on npm. What it publishes is set by `files` in
`package.json`: `dist/`, `brand/final/`, `docs/guide/`, `README.md`,
`AGENTS.md`, `llms.txt`, `CHANGELOG.md` and `tools/subset-icons.mjs` (the
`framework5-icons` command). The sources in `framework5/` stay in the
repository; `dist/components/` covers loading parts one by one.

1. Bump `version` in `package.json` and `F5.version` in `framework5/events.js`
   ([semver](https://semver.org): a class or token removed or renamed is a
   major version; before 1.0.0, a minor one), and add the release to
   `CHANGELOG.md`.
2. `npm run build` (the banner carries the version), commit, and tag `v<version>`.
3. `npm pack --dry-run` to see exactly what goes out.
4. `npm publish`. `prepublishOnly` refuses if `dist/` is out of date or the
   static tests fail.
