# Browser support

Framework5 targets the **current and previous major version** of the
evergreen browsers. Everything works and looks as designed in:

| Browser | Version | Released |
| --- | --- | --- |
| Chrome, Edge, Samsung Internet, Opera | 135+ | April 2025 |
| Safari, Safari on iPhone and iPad | 18.4+ | March 2025 |
| Firefox | 148+ | February 2026 |

Those are the versions that draw CSS `clip-path: shape()`, which the carved
outlines use. CI runs the browser tests in Chromium, WebKit (Safari's engine)
and Firefox.

## Older browsers

Down to about **Safari 17, Chrome 114 and Firefox 128** (mid 2023 to mid
2024), pages work fully and look nearly the same:

- **With the scripts** (`dist/framework5.js`, or `framework5/shape.js` when
  loading sources), `shape.js` redraws every carved outline as an SVG
  `path()`, which these browsers support. The tests check that the result
  matches the native outline pixel for pixel.
- **Without scripts**, each carved shape has a plain fallback: alerts,
  quotes and accordions become rounded boxes with the icon circle inside, the
  slider's fill and remainder meet under the thumb, and the loader and error
  states show their circle or triangle over the message pill without the
  melted joins. Buttons, the navbar, toasts, breadcrumbs and pagination keep
  their carve (they use masks, not `shape()`).

What sets that floor: `popover` (menus, pickers, popovers), `color-mix()`
(every tint), `:has()`, `@property` (the button hover melt and the toast
entrance; without it they show their end state at once), `sqrt()` (the
melting carve; without it the rest shape stays and only colours change)
and `mask-composite`.

Older than that is not supported: menus and pickers won't open, and colours
fall back to the plain values in the CSS.

## Settings visitors can change

| Setting | What Framework5 does |
| --- | --- |
| Reduced motion | durations drop to zero, morphs become fades ([Accessibility](accessibility.md#motion-rules)) |
| Reduced transparency | glass becomes solid |
| Zoom to 200%, phones from 320px | layouts reflow; tables scroll in their wrapper |
| Right-to-left (`dir="rtl"`) | mirrored with logical properties; not yet fully tested |
| Windows high contrast (`forced-colors`) | not yet handled: shapes lose their outlines |
| Print | backgrounds and the credit notice are hidden; a full print sheet is not done yet |
