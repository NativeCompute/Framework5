# Breakpoints and responsive behaviour

Framework5 is designed desktop-first and must work from 375px phones up to
1280px desktops: no horizontal page overflow, chrome that collapses, touch
targets of at least 44px. The tests check every mockup at 375px.

## The breakpoint tokens

| Name | Token | Width | What changes at or below it |
| --- | --- | --- | --- |
| xs | `--f5-bp-xs` | 420px | small phones: the navbar's items shrink to 48px |
| sm | `--f5-bp-sm` | 480px | phones: pagers show "Page 3 of 12", tables, forms and buttons compact |
| md | `--f5-bp-md` | 640px | large phones: grids go to one column, drawers and modals become bottom sheets, widget side bands stack, breadcrumbs fold |
| lg | `--f5-bp-lg` | 1024px | tablets: 3- and 4-column grids drop to 2 |
| xl | `--f5-bp-xl` | 1280px | desktops: the widest layout the mockups are drawn for |

Queries are written "max-width" (at or below) or "min-width" one pixel above
(from the next size up):

```css
@media (max-width: 640px) { /* below md */ }
@media (min-width: 641px) { /* md and up */ }
```

CSS can't read custom properties inside a media query, so stylesheets write
the pixel values. `tests/static.test.mjs` fails the build if any query in
`framework5/` uses a width that isn't one of the tokens, so keep to them in
your own CSS too.

## In JavaScript

`events.js` reads the tokens from the stylesheet:

```js
F5.breakpoints        // { xs: 420, sm: 480, md: 640, lg: 1024, xl: 1280 }
F5.below('md')        // true at 640px and narrower
F5.above('lg')        // true from 1025px
F5.media('md')        // MediaQueryList for (max-width: 640px)
F5.media('md', 'above').addEventListener('change', e => layout(e.matches));
```

You can pass a number instead of a name: `F5.below(900)`.

## Visibility helpers

| Class | Hidden when |
| --- | --- |
| `.f5-hide-below-sm` / `-md` / `-lg` | the viewport is at or below sm / md / lg |
| `.f5-only-below-sm` / `-md` / `-lg` | the viewport is above sm / md / lg |

```html
<span class="f5-btn__label f5-hide-below-sm">Export as CSV</span>
<p class="f5-only-below-md">Turn your phone sideways to see every column.</p>
```

## What each component does on small screens

| Component | Behaviour |
| --- | --- |
| `.f5-grid--2/3/4` | 4 and 3 columns become 2 at lg; 2 and 3 become 1 at md; 4 (small tiles) stays 2 until xs; `.f5-span-2` resets |
| `.f5-grid--auto` | as many columns as fit at `--f5-min` (260px default) |
| Widget bands | side bands stack above and below the inset at md; media bands get `--f5-widget-media-h` |
| Navbar | items 48px and tighter padding at xs; 6 or more items shrink together (down to 36px) at sm; the current item's label shows on touch; compact with no label on a phone held sideways (height ≤ 500px); steps aside while the on-screen keyboard is open |
| Modal | bottom sheet at md (full width minus 24px, clear of the home indicator); footer buttons share the row and wrap to full width at sm instead of being cut |
| Drawer | bottom sheet with drag-to-dismiss at md |
| Table | `data-f5-hide="md|sm|xs"` on a `<th>` hides that column at that breakpoint and below; names wrap at sm; anything still too wide scrolls inside `.f5-table-wrap` with a fade on the side that has more; checkbox band joins the inset below md; compact at sm |
| Breadcrumbs | three or more crumbs fold to Home › … › Current at md; a long current page wraps to two lines inside the pill |
| Pagination | numbers become "Page N of M" at sm |
| Forms | upload rows and pickers compact at sm |
| Content | code blocks, figures and pull quotes tighten at md |
| States | error state pills reflow at md |
| Tabs, segmented | scroll sideways instead of squashing labels, with a fade on the side that has more; the selected tab scrolls into view |
| Buttons | never wider than their container: a long label wraps to two lines inside the pill |
| Widget head | when the title and the actions don't fit on one line at md, the actions move above the title |
| Action bar | the actions move to a second row at md rather than squeeze the title |
| Announcement | wraps to two lines inside the pill at sm |
| Accordion | answers use the full width and questions are smaller at sm |
| Toasts | up to the full width at sm; at most two on a phone held sideways; swipe sideways to dismiss |
| Tooltips | on touch, a long press shows the tooltip |
| Menus and pickers | a panel opening downward stops above the navbar |

## Touch

On touch screens (`pointer: coarse` / `hover: none`):

- Hover styles live in `@media (hover: hover)`, so nothing stays highlighted after a tap.
- Small controls keep their drawn size but get a larger hit area: links in running text, footnotes,
  breadcrumbs, page numbers, chip remove buttons, heading anchors. `.f5-btn--sm` becomes 44px.
- `html` has `scroll-padding-bottom`, so focused fields and anchor jumps land above the navbar.
- Content, sheets, toasts and the navbar keep clear of safe areas (notch, home indicator) via `env(safe-area-inset-*)`.
  Add `viewport-fit=cover` to the viewport meta tag, as in [Getting started](getting-started.md).

