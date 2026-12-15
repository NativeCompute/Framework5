# Framework5 — shared build spec

This is the contract every part of Framework5 is built against. Token names and
class names here are fixed so tokens, components and mockups can be built in
parallel. If you need to change or add something, append it to
`docs/coordination.md` (see bottom) instead of silently diverging.

Plain CSS, no build step needed. Pages include one stylesheet: `framework5/framework5.css`
(which `@import`s the rest, self-hosted fonts first), or the bundle in `dist/`
(`npm run build`). The user documentation is `docs/guide/`; this file stays the
build contract. Breakpoints: `--f5-bp-xs/sm/md/lg/xl` (420/480/640/1024/1280);
media queries use only these widths.
One tiny optional JS file is allowed (`framework5/framework5.js`) only for things
CSS cannot do; everything in the spec must work without it.

## Files and owners

| File | Owner |
| --- | --- |
| `framework5/tokens.css` — all custom properties, accent themes | tokens agent |
| `framework5/base.css` — reset, typography, layout utilities, icons | tokens agent |
| `framework5/components.css` — every component below | components agent |
| `framework5/framework5.css` — `@import` of the three above, in order | tokens agent |
| `docs/guide/laws-of-ux.md` — every law from lawsofux.com, in depth | laws agent |
| `docs/guide/principles.md` — how Framework5 applies the laws (rules + numbers) | laws agent |
| `docs/components.html` — living showcase of every component | components agent |
| `mockups/*.html` — example pages | mockups agent |

## Global rule: concentric corners

Any rounded shape nested inside another rounded shape shares its corner
pivot: **inner radius = outer radius − the gap between them**, floored at 0.
Never eyeball an inner radius.

Mechanism (fixed): a container that holds nested shapes sets two properties,

```css
--f5-r: 32px;            /* its own radius */
--f5-p: 10px;            /* gap from its edge to its children */
border-radius: var(--f5-r);
padding: var(--f5-p);
--f5-inner-r: max(calc(var(--f5-r) - var(--f5-p)), 0px);
```

and a nested child uses `border-radius: var(--f5-inner-r)`. A child that is
itself a container sets its own `--f5-r: var(--f5-inner-r)` value via a
helper class `.f5-nest` (tokens agent defines it in base.css; because of
custom-property cycles, `.f5-nest` must compute from a parent-provided value,
e.g. parent exposes `--f5-child-r` and `.f5-nest { --f5-r: var(--f5-child-r) }`;
tokens agent picks the exact working pattern and documents it in base.css
and coordination.md). Pills are the special case: radius = height/2, so an
icon circle inset by `p` inside a pill of height `h` has diameter `h − 2p` and is
automatically concentric.

## Global rule: headless

There is **no top navbar, header bar or any other element pinned to the top**
of the page. The floating bottom navbar is the only navigation. Things a top
bar would normally hold go elsewhere: brand and page title live in the page
content itself, account/search/notifications become navbar items, unsaved
changes turn the navbar itself into the save/discard prompt (see Floating
navbar), other sticky page actions go in the bottom action bar (`.f5-actionbar`), and toasts appear at
the bottom, stacked above the navbar.

## Global rule: space to breathe

Every element and every piece of text gets room around it: never squashed
against an edge or a neighbour, never floating in wasted space. Concretely:

- Text never sits closer than 16px to the edge of the shape that holds it
  (24px inside widget bodies and the widget head). Labels inside pills follow
  the pill's own padding.
- A widget title has 16px above it, 14px between it and the inset rect, and its
  left edge lines up with the inset's content (shell gap + body padding).
- Inner spacing is always smaller than outer spacing (a widget's internal gaps
  are tighter than the gaps between widgets), so grouping stays readable.
- Use the 4/8px spacing scale; if something looks cramped, step up one token,
  if it looks lost, step down one. Don't invent in-between values.

## Global rule: continuity

When an element has already been styled somewhere in Framework5, reuse that
style, or adapt it, instead of inventing a new look. Everything that selects
between options (navbar, tabs, segmented control) is a pill track with pill
items, and the selected item is a solid accent fill (accent marks "you are
here" as well as the one primary action). Everything that shows an icon with a
label (buttons, toasts, list rows) uses the icon-circle-in-pill shape. Before
adding a new style, find the closest existing component and extend it.

## Color

Dark mode only for v1. Background is a plain, very dark gray; text is near-white.
(The brief said "white text (most likely #333)". #333 is a dark gray, so we read
it as: near-white text, with #333-ish used as the lighter surface tone.)

| Token | Value | Use |
| --- | --- | --- |
| `--f5-bg` | `#0f0f11` | page background |
| `--f5-surface-1` | `#1a1a1d` | widget outer shell |
| `--f5-surface-inset` | `#121214` | indented inner rect (darker than shell) |
| `--f5-surface-2` | `#26262a` | default button, inputs, raised bits |
| `--f5-surface-3` | `#333338` | hover / lighter tone, button icon circle |
| `--f5-line` | `rgba(255,255,255,.07)` | hairlines |
| `--f5-text` | `#f4f4f5` | primary text |
| `--f5-text-2` | `#a3a3ab` | secondary text |
| `--f5-text-3` | `#6c6c75` | tertiary / disabled |
| `--f5-accent` | per theme | the single attention color |
| `--f5-accent-2` | per theme | accent icon-circle (slightly lighter than accent) |
| `--f5-on-accent` | per theme | text on accent (dark) |
| `--f5-accent-soft` | accent at ~14% alpha | tints, focus halos |
| `--f5-glass-bg`, `--f5-glass-blur`, `--f5-glass-line` | | glassmorphism for floating elements |
| `--f5-success`, `--f5-danger` | muted, never competing with accent | status only |

Accent themes via attribute on `<html>`: `data-f5-accent="orange"` (default,
saturated orange ~`#ff6b1a`), `"lime"` (neon green ~`#9dff3a` or `#3dff8f`),
`"blue"`, `"pink"`, `"yellow"`. One accent per page. Accent is reserved for the
one thing the page wants you to do/see (Von Restorff); never decorative.

## Typography

Fonts (from Google Fonts, self-hosted in `framework5/fonts/`): **Urbanist** primary for display and body. Questrial for
small UI text where Urbanist gets thin (captions, labels, navbar labels) is
allowed. Numans optional for overlines/eyebrows. **Orbit is dropped** unless the
tokens agent finds a strong reason (it is a Korean retro display face and
clashes with Urbanist's geometric tone). Tokens agent makes the final call and
records it.

Big type: base body size 18px, line-height 1.55. Scale tokens
`--f5-fs-xs` … `--f5-fs-5xl` (roughly 13, 15, 18, 22, 28, 36, 48, 64, 88px;
use `clamp()` for the top sizes). Headings tight (line-height ~1.05, slight
negative tracking). Classes: `.f5-display`, `.f5-h1`…`.f5-h4`, `.f5-body`,
`.f5-small`, `.f5-eyebrow`, `.f5-muted`, `.f5-num` (tabular numbers).

## Spacing, motion, layout

`--f5-space-1`…`--f5-space-10` on a 4/8px rhythm (4, 8, 12, 16, 24, 32, 48, 64, 96, 128).
Motion: `--f5-dur-fast: 120ms`, `--f5-dur: 200ms`, `--f5-dur-slow: 320ms`,
`--f5-ease: cubic-bezier(.2,.8,.2,1)`. Everything under 400ms (Doherty).
Honor `prefers-reduced-motion`.
Layout utilities in base.css: `.f5-container` (max ~1200px, side padding),
`.f5-stack` (vertical gap), `.f5-row` (horizontal gap, wrap), `.f5-grid` with
`.f5-grid--2/3/4` and responsive collapse, `.f5-page` (bottom padding so content
clears the floating navbar).

## Backgrounds

Optional backdrop presets in `framework5/backgrounds.css` (generated by
`tools/build-backgrounds.py`): `halftone` (diagonal dots that grow and melt
into each other from top left to bottom right), `concentric`, `waves`,
`orbits`, `dots`, `aurora`, plus a `data-f5-grain` overlay. Use
`data-f5-bg="…"` on `<body>` (fixed to the viewport) or on any element (fills
only it). Each preset is a mask painted in one colour: neutral (text colour)
by default, `data-f5-bg-tone="accent"` for the accent. Tune with
`--f5-bg-strength`. One preset per page, low strength, shapes at the edges
and corners, never animated. Gallery: `docs/backgrounds.html`.

## Icons

Rounded, filled by default: **Material Symbols Rounded** with `FILL 1`.
`<span class="f5-icon" aria-hidden="true">home</span>`; `.f5-icon--outline` sets FILL 0.
Sizes `.f5-icon--sm/--lg`.

## Components (class API — components agent implements)

**Widget / container** — big rounded rect with an indented darker rect inside.

```html
<section class="f5-widget">
  <header class="f5-widget__head">            <!-- optional; when present the -->
    <h3 class="f5-widget__title">Revenue</h3>  <!-- inset rect starts lower and -->
    <div class="f5-widget__actions">…</div>    <!-- the title sits in the gap up top -->
  </header>
  <div class="f5-widget__body">…</div>          <!-- the darker inset rect, concentric -->
</section>
```
Variants: `--flush` (no inset, content directly on shell), `--accent` (accent
shell), `--glass`. Widgets nest; corners stay concentric.

**Button** — pill, with a lighter circle on the left or right holding the icon.

The icon circle is as tall as the pill and separate from it: the pill is
carved around it, a round notch sharing the circle's centre, leaving an empty
ring between circle and pill; the two tips where the notch meets the pill's edges are rounded. Every
pill that holds an icon circle is carved the same way (buttons, announcement,
toasts, the navbar save prompt) via the shared "Carved pill" rule, and the
pill's border follows the carved outline.

Precision: the carved body is cut by an analytic gradient mask (edge ramp
about one device pixel), and its 1px border is a vector path
(`clip-path: shape()`), one continuous ring with no seams. The body must not
use clip-path: Chrome clips a backdrop-filter only to the clip-path's
bounding box, which shows as a faint box in the ring. Browsers without
`shape()` fall back to the SVG border masks. Icon circles are cut with
`--f5-round-mask`, whose edge ramp stays about one device pixel wide, so they
are evenly round at every zoom. Carved hosts get their stacking context from
`z-index: 0`, never `isolation`: isolation makes a backdrop root and empties
the glass blur.

Hover (Andrew, Dec 15, replaces the Dec 12 sweep): a carved button melts.
The ring closes (notch radius and tip fillets shrink with the gap, the tips
run round the circle) while circle and pill take `--fill`; the label slides
toward the icon's side and the icon crosses over, so the two end as one
group, 8px apart, centred in the pill (Andrew: not spaced out to the ends).
The icon fades out fast as it leaves (drifting 6px onward) and back in once
landed. Mirrored for `--icon-end` and RTL. One registered number
`--f5-melt` (400ms) drives all of it, on the curve `--f5-ease-melt` =
cubic-bezier(.45, 0, .05, 1), fitted to Andrew's velocity graph (soft start,
sharp peak at ~27% of the time, long smooth tail). Moves are linear in
`--f5-melt`, fades smoothstep. As a transition, leaving mid-way reverses
from the current point, and so does hovering again. The toast entrance
uses the same curve. The body mask is drawn
from live values (sqrt() for the fillet centre) and placed by `--_sd`, so
no transform; once merged the notch closes under the circle and the disk
fades out, leaving one plain pill. Ghost fades its circle while the notch
closes (two see-through layers can't overlap). Menu triggers keep a plain
hover. Reduced motion: colours merge, nothing travels.

```html
<button class="f5-btn f5-btn--primary">
  <span class="f5-btn__icon"><span class="f5-icon">arrow_forward</span></span>
  <span class="f5-btn__label">Get started</span>
</button>
```
Icon side: `.f5-btn--icon-end` puts the circle on the right. Variants:
default (surface-2 body, surface-3 circle), `--primary` (accent body,
accent-2 circle), `--ghost`, `--danger`. Sizes `--sm`, `--lg`. Icon-only:
`.f5-btn--icon` (just the circle). Plain label-only allowed. Min hit area 44px (Fitts).

**Floating navbar** — bottom, detached from edges, glass pill, icons only.
On hover/focus of an item the pill grows upward (taller at the top only, the
bottom edge stays put) and the hovered item's page name appears in that new
top space, centred on the bar (not above the icon); shape goes from pill to rounded rectangle (concentric radii with
item highlight).

```html
<nav class="f5-navbar" aria-label="Primary">
  <a class="f5-navbar__item" href="#" aria-current="page">
    <span class="f5-navbar__label">Home</span>
    <span class="f5-icon">home</span>
  </a>
  …
</nav>
```
The current page's item is a solid accent circle with the icon in
`--f5-on-accent`. Must work with keyboard (`:focus-visible`), touch (current item label can show),
reduced motion, and labels must remain accessible names. Max ~5–7 items (Hick, Miller).

**Navbar as the save prompt.** While a form has unsaved changes you can't
leave without saving or discarding, so the navbar itself morphs into the
prompt: the same glass shell widens or narrows to fit an icon circle, "N
unsaved changes", a Discard button and a primary Save button (same 52px
height, concentric). Saving or discarding morphs it back into the navbar.
Markup: `data-f5-guard="formId"` on the nav plus a `.f5-navbar__prompt` child;
`framework5.js` tracks changes, animates the width and cross-fades the
contents (instant under reduced motion), makes the hidden layer `inert`, and
warns before closing the tab. Without JS, toggle `.is-dirty` yourself.

**Announcement** — `.f5-announce`: a "what's new" line placed at the top left
of the page, in the flow. An accent icon circle (`__icon`) sits in a round
notch carved into the info pill (`__body`), like buttons.

**Menu** — `.f5-menu` (popup/dropdown, `framework5/menu.css` + `menu.js`).
The open menu and its trigger are one shape: the trigger's pill is a bump on
the panel's edge, joined by concave fillets (the loading overlay's technique),
with one 1px hairline around the whole outline. The path is built in JS from
the trigger's real size and snapped to device pixels. Each panel side runs
flush with the trigger's side or stands out by a full shoulder; it flips above
and to the other side near the viewport. Panel r 36, 8px rim, darker inset body r 28 (like a widget), item pill 22 inset 6; icon
circle 32 inside the 44 item. Checked items (`menuitemradio`/`checkbox`) are
solid accent. The menu sits in the top layer (`popover="manual"`) and shows a
bodyless ghost of the trigger in the bump. Opening grows the panel out of the
trigger (width, height, corners and fillets on one progress value); reduced
motion fades only. Markup: trigger `aria-haspopup="menu" aria-controls`, menu
`.f5-menu > .f5-menu__list[role=menu] > .f5-menu__item` (`__icon`, `__label`,
`__hint`, `__check`), `__group`, `__heading`, `__sep`, `--danger`;
`data-f5-align="start|center|end"`.

**Advanced form controls** — `framework5/forms.css` + `forms.js` (load after
`menu.js`). `.f5-picker` is a field-shaped button (looks like `.f5-select`)
that opens a melting `.f5-menu` popup: `.f5-combo` (searchable select: search
pill + `role=listbox` of `.f5-option` pills, same sizes as menu items,
selected = solid accent, accent- and case-insensitive search over label, hint
and `data-keywords`) or `.f5-datepicker` (built in JS: month grid of 44 day
circles that become pills of the same radius in a wider field; title opens a
year then month grid; `data-f5-min/max/week-start`). Each writes into a
`hidden` text input inside the popup and fires input + change. `.f5-slider`:
pill track, accent fill carved around a full-height thumb (accent-2) that shows
the value, native range input on top for keys/AT; `data-f5-suffix`,
`data-f5-ticks`. `.f5-upload`: dashed drop zone (`<label>` around the file
input; `--compact` one-row variant) and carved 56px `.f5-file` rows (thumbnail
or file icon circle, opaque accent progress tint, error rows that say how to
fix; `data-f5-max-size`, event `f5-upload-files`).

**Overlays** — `framework5/overlays.css` + `overlays.js` (load after
`menu.js`). Every panel follows the menu family: solid surface-2 rim, darker
surface-1 inset body, concentric corners. `.f5-modal` (dialog, 32 → 24, exit
animation, Escape / backdrop / `data-f5-close` dismiss); `.f5-modal--alert`
(`role=alertdialog`, 88px emblem bump melted into the panel top with concave
fillets, tones `--danger/--warning/--success`, no backdrop dismiss,
type-to-confirm via `data-f5-confirm` + `data-f5-requires`); `.f5-drawer`
(floating side sheet 12px off the edges, `--start`, `--wide`, bottom sheet with
drag-to-dismiss under 640px); `.f5-popover` (a `.f5-menu` holding content,
trigger `aria-haspopup="dialog"`, melts from its trigger via menu.js);
floating tooltip `data-f5-tooltip` / `data-f5-shortcut` (32px light pill,
melted nub, top layer, flips/clamps); `.f5-accordion` (`<details>` rows, shell
36 → item 28; full-row icon circle in the item's corner with the item carved
around it like a button; open item's icon circle solid accent, `--flush`).
Docs: docs/overlays.html.
**Sortable, selectable tables** — `framework5/table.css` + `table.js` on top of
`.f5-table`. Headers with `data-f5-sort` (`text` natural order, `number`,
`date`; a cell's `data-sort` overrides its text) become 32px sort pills
(r 16, 24px icon circle at p 4); the sorted column's arrow sits in a solid
accent circle, others show a quiet unfold icon. Rows glide to their new
place (FLIP, 280ms; none under reduced motion); blanks sort last.
`.f5-table--select` adds a `.f5-table__select` checkbox column (header =
select all, indeterminate for some). Click a row or its box, Shift+click for
a range, Escape clears. Selected rows are an opaque accent tint; touching
selected rows melt into one block with round ends (r 22 = checkbox r 8 + 14).
Inside a widget (≥ 641px) the checkboxes sit in a 40px band of the outer
shell, left of the inset; row tints stay in the inset (r = body r − body p).
Bulk actions: the navbar morphs into `.f5-navbar__prompt--bulk`
(`data-f5-bulk-for="table-id"`), the same shell and carve as the save prompt,
with the count in a solid accent circle. Unsaved changes win if both apply.
Events `f5:selectionchange`, `f5:bulkaction`, `f5:sort`; API `window.F5Table`.

**Also needed** (components agent names them `f5-*` and documents in
components.html): text input + label + hint + error (`.f5-field`, `.f5-label`,
`.f5-input`, `.f5-hint`, `.f5-error`), textarea, select, switch, checkbox,
segmented control, chip/badge, stat (big number + label + delta), list rows,
avatar, progress bar (concentric track/fill), tabs, toast, modal/sheet (glass),
action bar (glass pill docked above the navbar; replaces any top bar), table, tooltip, divider.

**Charts** — `framework5/charts.css` (imported by framework5.css) + optional
`framework5/charts.js`. `<figure class="f5-chart" data-f5-chart='{json}'>`
draws line/area, bar (progress-track columns, stacked pills, or plain
grouped bars with `"tracks": false`), donut and concentric rings as SVG at
real pixel size; `.f5-spark` sparklines; CSS-only `.f5-barlist` and
`.f5-meter`; `.f5-legend` keys shaped like their marks; tooltip = the
framework tooltip. One series/category in the accent, the rest a neutral
ramp (`--f5-chart-n1..n3`); fills are opaque mixes into `--f5-chart-bg`.
Keyboard: focusable, arrows move, values in a hidden table. Docs: docs/charts.html.
## Behaviour: events and toasts (events.js, toast.js)

Scripts load in this order, all `defer`: `events.js` first, then
`framework5.js`, `menu.js`, `forms.js`, `overlays.js`, `table.js`,
`navigation.js`, `charts.js`, `toast.js`. Demo: `docs/behaviour.html`.

**Event contract.** Every component event is a bubbling, composed
`CustomEvent` named `f5:<name>`, fired on the component's own element, payload
in `detail`. Open/close is shared: `f5:open` / `f5:close` with
`detail.component` = menu | select | datepicker | popover | dialog | drawer |
accordion | toast. Selections are `f5:select` with `detail.value` for menus,
selects and dates alike. Navbar morphs fire `f5:navbar-state` { state, on }.
Buttons inside toasts fire a cancelable `f5:action`. Table (`f5:sort`,
`f5:selectionchange`, `f5:bulkaction`), pager (`f5:page`) and upload
(`f5:upload-add`, `f5:upload-remove`) keep their names. New components emit
with `F5.emit(el, name, detail, { cancelable })`, never a hand-made
`CustomEvent`, and listen with `F5.on`.

**Toasts.** `F5.toast({ title, text, tone, icon, action, close, duration, id })`
returns a handle (`update`, `dismiss`, `closed`). Shortcuts `.success`,
`.error`, `.warning`, `.info`, `.promise`, `.dismissAll`, `.config`; `F5.notify`
is the same function; `data-f5-toast` triggers one from markup. Newest toast
nearest the navbar, at most 3 on screen, the rest queued. Auto-dismiss 4–9 s by
text length, at least 8 s with an action or for danger, `duration: 0` stays;
the clock pauses on hover, focus and hidden tab. Alt+T focuses the newest
toast, Escape closes it. One announcement per toast through `F5.announce`
(danger assertive); the region is not itself live. Reduced motion: fade only.
Warning tone and the busy (spinning icon) state are in `toast.css`.

**Bridge (until each component PR emits through F5.emit).** `events.js`
renames the older events (`f5-menu-select`, `f5-select` → `f5:select`;
`f5-upload-files` → `f5:upload-add`; `f5-upload-remove` → `f5:upload-remove`)
and derives `f5:open` / `f5:close` from popover / `<details>` toggle events and
the `<dialog>` open attribute, and `f5:navbar-state` from the navbar's classes.
A component that emits lifecycle events itself sets `data-f5-emits="lifecycle"`
on its element so the bridge skips it. Integration per open PR:

| PR | Change when it rebases on this |
| --- | --- |
| 3 menus (`menu.js`) | `dispatchEvent('f5-menu-select')` → `F5.emit(menu, 'select', { component: 'menu', value, item, checked })`; optionally emit open/close in `show`/`hide` (with `trigger`) and mark menus `data-f5-emits="lifecycle"`. |
| 4 forms (`forms.js`) | `f5-select` → `F5.emit(pop, 'select', { component: 'select' \| 'datepicker', value, … })`; `f5-upload-files` → `'upload-add'`, `f5-upload-remove` → `'upload-remove'`. Keep firing native `input`/`change` on the hidden input. |
| 5 tables (`table.js`, `framework5.js`) | Already `f5:`-named; switch to `F5.emit`. `F5Navbar.setState` should `F5.emit(nav, 'navbar-state', { state, on })` (the bridge does it today from the class). |
| 7 overlays (`overlays.js`) | `F5Overlay.open/close` emit `f5:open` / `f5:close` { component: 'dialog' \| 'drawer', returnValue } and set `data-f5-emits="lifecycle"`; a cancelable `f5:beforeclose` there would let pages block a close. Accordions are covered by the bridge. |
| 6 states, 8 charts, 9 navigation | `navigation.js` already fires `f5:page`. Charts: replace their private live region with `F5.announce`. States: optional, `F5.toast.promise` reuses the busy look. |

## Coordination

`docs/coordination.md` is the shared channel between agents. Before starting,
read it. When you make a decision others depend on (a token name, a pattern,
a dropped font, a new class), append a dated line under your agent's heading.
Before finishing, read it again and reconcile anything others posted that
affects you.

**Opaque colour (Andrew).** Anything coloured is never see-through: active
icons and buttons, toast icon circles, badges, chips, soft tints and coloured
outlines. A soft tint is the colour mixed into an opaque surface
(`color-mix(in oklab, colour N%, var(--f5-surface-1))`), never the colour at
low alpha. Only glass (the neutral blurred body) is translucent.

**Widget bands (Andrew).** Besides the title space on top, a widget's shell can
reserve space on the left (`.f5-widget__start`), right (`.f5-widget__end`) and
bottom (`.f5-widget__foot`) for text, images or controls. Size a band with
`--f5-band` (width for start/end, min-height for the foot) or the presets
`.f5-band--sm / --md / --lg` (tokens `--f5-widget-band-*`, `--f5-widget-foot-*`);
left unset it fits its content. Text bands breathe like the title
(`--f5-widget-band-gap`, 16px plus the shell gap); the foot mirrors the head
and lines up with the inset's content. `.f5-band--media` fills a band with an
image whose radius is r − p, so it is concentric with the shell, and sits one
shell gap from the inset. On phones (≤ 640px) side bands stack above and
below the inset.

```html
<section class="f5-widget">
  <div class="f5-widget__start f5-band--media f5-band--md"><img src="…" alt=""></div>
  <div class="f5-widget__body">…</div>
  <footer class="f5-widget__foot"><span>Source: Stripe</span><span>2 min ago</span></footer>
</section>
```


**Loading overlay (Andrew).** `.f5-loading` (page) or `.f5-loading--inline`
(its container) dims what is behind with the scrim and centres `.f5-loader`:
a spinner on a round backing and "Loading" on a pill, melted into one
shape by concave fillets (circle r 64 with a 112px spinner; the pill is 132px wide, narrower than the circle, its end caps joined to the circle by r 12 fillets; geometry from `tools/build-loader.py`). The outline and its 1px hairline are vector paths; backing
and spinner are solid. Reduced motion: the spinner turns slowly. Scale everything with `--f5-loader-u` (default 1px).

**Error states (Andrew).** The loader's melted shape, for problems on the page.
`.f5-errorstate--warning` (not that bad): a solid warning triangle on a
backing that follows the triangle (gap 8, concentric corners).
`.f5-errorstate--critical` (bad): a solid circle with an X on a round backing. Both emblems are the page accent (solid) with `--f5-on-accent` glyphs.
Emblems are big (triangle 136px wide, circle 112px). Each melts into a pill
(corner r 26) holding `__title` and an optional `__text`; the pill hugs its
text (20px side padding). A title-only error whose title fits gets
`--compact` (added by framework5.js, or by hand): a fixed pill narrower than
the emblem, joined to it at its corners, so a short word never sits on a
wide, empty pill.
Outlines and the 1px hairline are vector paths from `tools/build-errors.py`.
Use `role="status"` for warnings and `role="alert"` for critical errors.

## States: loading, empty, error (framework5/states.css)

Live sheet: `docs/states.html`. Error page mockup: `mockups/error.html` (404; `#500` for the server error).

**Which state.** Under 400ms: nothing. An action: busy button. Content
arriving: skeletons. Blocked page/container: loading overlay. Something to
know: alert or banner. Nothing here: empty state. Content can't load: error
state or error page.

**Spinner.** `.f5-spinner` is the loader's spinner at any size (`--sm` 16,
24, `--lg` 40, `--xl` 56 or `--d`): accent arc with round ends on an opaque
track. `--ink` draws it in the current colour. `.f5-inline-loading` = spinner + small text.

**Busy button.** `aria-busy="true"` on a `.f5-btn` with an icon circle: the
glyph fades and the circle itself spins (concentric ring in the circle's
ink on an opaque ink/circle mix). No width change. Label-only buttons take a
`.f5-spinner--ink` before the label.

**Skeleton.** `.f5-skeleton` blocks in opaque surface-2. One shimmer band
for the whole page (`background-attachment: fixed`). Variants `--text`,
`--title`, `--circle`, `--pill`, `--stat`; layouts `.f5-skeleton-lines`,
`.f5-skeleton-row`. Blocks take the widget body's concentric child radius
(floored at 10px). Region gets `aria-busy="true"`, placeholders `aria-hidden`.
Reduced motion: no shimmer.

**Alert / banner.** `.f5-alert`: the icon circle (44px) sits in the box's
top-left corner with the corner's radius (box r = 22), and the box is carved
around it with the button's ring and fillets (vector `clip-path: shape()`
body + 1px hairline). One line = exactly a carved pill. Parts: `__icon`,
`__body` (`__title`, `__text`, `__list`, `__actions`), `__close` (36px circle
4px in: concentric with the corner). Tones `--success`, `--warning`,
`--danger` mix into the surface (opaque); `--accent` is a solid accent circle
and counts as the view's accent. `--banner` is full width with actions at the
end of the line, in the page flow (never pinned: headless).

**Empty state.** `.f5-errorstate--empty` shares the critical shape (one path
from `tools/build-errors.py`) with a neutral emblem and no floating shadow.
`.f5-errorstate__actions` (any error state) puts buttons inside the pill:
10u under the text, 16u above the pill's bottom (the same room the pill gives
text), so the spacing reads even (Andrew). Buttons scale with `--u`. `--sm` (u 0.8) for inside widgets, text keeps its size.

**Field states.** Errored field labels take the danger tone; error icons are
filled. `.f5-input-wrap--end` holds a trailing `.f5-spinner` (checking) or
`.f5-input-status` icon (`--success`, `--danger`). Long forms that fail on
submit put an `.f5-alert--danger` with `__list` links at the top.
