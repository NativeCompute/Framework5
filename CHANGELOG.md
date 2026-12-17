# Changelog

Framework5 follows [semver](https://semver.org). Until 1.0.0, a minor version
(0.x.0) may rename or remove classes and tokens; each one says so here.

## 0.1.0 (unreleased)

The first npm release.

- **Alerts:** a one-line alert is now drawn as a carved pill (`.is-line`, set by
  `framework5.js` and rechecked when the text wraps). Before, its corner
  outline left a broken sliver under the icon circle.

- **Navbar on touch screens:** no empty label strip above the save or bulk
  prompt, and the current page's label stays in its strip after the prompt
  closes (the return animation no longer leaves a filter on the items).

- **Credit notice:** in the "Built on Framework5" pill the F5 mark is 14% smaller and the wordmark 27% larger (its capitals now match the "Built on" text)
  (`MARK` and `WORD` in `tools/build-credit.py`), so the lockup sits in
  proportion with the text. The pill is about 12px wider.

- **Older browsers:** carved outlines no longer break in browsers without CSS
  `shape()` (Safari before 18.4, Firefox before 148). The new `shape.js`
  (part of `dist/framework5.js`) redraws them as SVG paths; without scripts
  they fall back to plain rounded shapes. Before, the slider showed one solid
  accent bar and error states showed grey boxes. See
  [Browser support](docs/guide/browser-support.md).
- **Carved outlines in the CSS** are now written as `--f5-shape: shape(…)`
  plus `clip-path: var(--f5-shape…)`. Write new ones the same way (a test
  checks).
- **Icons:** the icon font uses `font-display: block`, so slow connections no
  longer show icon names as words. New `npx framework5-icons` builds a font
  with only the icons a site uses (the docs and mockups: 133 icons, about
  100 KB instead of 3.1 MB).
- **Layered CSS:** `framework5/css/layered` (`dist/framework5.layered.css`)
  wraps everything in `@layer framework5`, so an app's own CSS wins without
  `!important`.
- **Tests** run in WebKit and Firefox as well as Chromium (`F5_BROWSER`).
- Version set to 0.1.0 (was 1.0.0, never published).
- **Button hover melt** (replaces the hover sweep): on a carved button the
  icon circle and the pill flow into one pill, the label slides toward the
  icon's side, and the icon fades out and reappears on its other side, the
  two centred together. Mirrored for `--icon-end` and right-to-left.
  `--f5-sweep` is gone; the new registered number is `--f5-melt` and the
  length `--f5-dur-melt` (400ms), its curve `--f5-ease-melt`.
  Menu triggers (`aria-haspopup`) keep a plain hover.
- **Toast entrance:** the icon circle scales in, the pill grows sideways
  from the centre out, then the text fades in (`--f5-toast-t`,
  `--f5-dur-toast`, 460ms). Replaces the fade-and-rise `f5-toast-in`.
- **Right to left:** carved buttons, toasts, the announcement and the
  navbar prompt now carve on the side the icon is actually on.
