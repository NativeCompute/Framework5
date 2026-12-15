# JavaScript and events

All Framework5 JavaScript is optional, dependency-free and progressive: pages
work without it, and each script only adds behaviour CSS can't. Every script
is a self-contained IIFE that waits for the DOM, so `defer` is all you need.

## The scripts

Load `events.js` first, then the rest in this order (the bundle
`dist/framework5.js` is all of them in this order):

| Script | Adds | Global |
| --- | --- | --- |
| `events.js` | the event API, screen-reader announcements, breakpoints, the bridge for older event names | `window.F5` |
| `shape.js` | carved outlines in browsers without CSS `shape()` ([browser support](browser-support.md)); does nothing in current browsers | `window.F5Shape` |
| `framework5.js` | tabs, `data-f5-open` / `data-f5-close` dialogs, the unsaved-changes guard, navbar states, compact error states | `window.F5Navbar` |
| `menu.js` | popup menus melted into their trigger | `window.F5Menu` |
| `forms.js` | searchable select, date picker, slider, upload (needs `menu.js`) | `window.F5Forms` |
| `overlays.js` | dialog animation and lifecycle, alert dialogs, drawers, popovers, tooltips, accordions (needs `menu.js`) | `window.F5Overlay` |
| `table.js` | sorting, selection, bulk actions | `window.F5Table` |
| `navigation.js` | pagination builder | `window.F5Pager` |
| `charts.js` | SVG charts and sparklines | `window.F5Charts` |
| `toast.js` | toasts from code and markup | `F5.toast`, `F5.notify` |
| `content.js` | code-block lines, marks, diffs and copy; video posters | none |

The component globals are also reachable through `F5`: `F5.menu`,
`F5.forms`, `F5.table`, `F5.overlay`, `F5.pager`, `F5.charts`, `F5.navbar`
(undefined until their script has loaded).

## window.F5

```js
F5.on(type, handler)                      // listen on document
F5.on(target, type, handler)              // target: an element, or a CSS selector (delegated)
F5.once(…)                                // same, fires once
F5.off(target, type, handler)
F5.emit(el, type, detail, { cancelable }) // → false if a listener called preventDefault()
F5.announce(text, { assertive })          // screen-reader announcement through a shared live region
F5.reducedMotion()                        // true under prefers-reduced-motion
F5.ready(fn)                              // run fn once the DOM is parsed
F5.breakpoints                            // { xs, sm, md, lg, xl } in px, read from tokens.css
F5.below('md') / F5.above('md')           // viewport at/below 640px / from 641px
F5.media('md', 'below' | 'above')         // the MediaQueryList, to listen for changes
F5.credit(false | true)                   // hide / show the "Built on Framework5" notice; F5.credit() → shown?
F5.version                                // '0.1.0'
```

- `type` may skip the prefix: `'select'` is `'f5:select'`. Several types can
  be space-separated: `F5.on('open close', …)`.
- `F5.on` returns a function that unsubscribes.
- A selector target is delegated: the handler runs when the event comes from
  inside a matching element, including elements added later, with `this` set
  to the match.

```js
// every open and close, whatever the component
F5.on('open close', e => console.log(e.type, e.detail.component));

// only selections from one menu
F5.on('#sort-menu', 'select', e => sortBy(e.detail.value));

// your own cancelable event
if (F5.emit(card, 'archive', { id }, { cancelable: true })) archive(id);
```

## The event contract

Every Framework5 event is a bubbling, composed `CustomEvent` named
`f5:<name>`, fired on the component's own element, with its payload in
`event.detail`. New components emit with `F5.emit`, never a hand-made
`CustomEvent`, and listen with `F5.on`.

| Event | Fired on | Detail |
| --- | --- | --- |
| `f5:open` | menu, picker, popover, dialog, drawer, accordion item, toast | `{ component, trigger? }` |
| `f5:beforeclose` | dialog, drawer | `{ component, returnValue }`, cancelable |
| `f5:close` | as `f5:open` | `{ component, trigger?, returnValue?, reason? }` |
| `f5:select` | menu, searchable select, date picker | `{ component, value, item?, option?, date?, checked? }` |
| `f5:navbar-state` | navbar | `{ state: 'is-dirty' \| 'is-bulk', on }` |
| `f5:action` | toast | `{ component: 'toast', action, toast }`, cancelable (keeps the toast open) |
| `f5:sort` | table | `{ column, direction }` |
| `f5:selectionchange` | table | `{ rows, count }` |
| `f5:bulkaction` | table | `{ action, rows }` |
| `f5:page` | pager | `{ page }` |
| `f5:upload-add` | upload zone | `{ items: [{ file, el, progress(pct), done(), error(msg) }] }` |
| `f5:upload-remove` | upload zone | `{ file }` |

`component` is one of `menu`, `select`, `datepicker`, `popover`, `dialog`,
`drawer`, `accordion`, `toast`.

Native events still fire too: pickers fire `input` and `change` on their
hidden inputs, `<dialog>` fires `close`, `<details>` fires `toggle`.

### The bridge

`events.js` translates event names from before the contract, so older code
keeps working: `f5-menu-select` and `f5-select` → `f5:select`,
`f5-upload-files` → `f5:upload-add`, `f5-upload-remove` → `f5:upload-remove`.
It also derives `f5:open` / `f5:close` for popovers, `<dialog>` and accordion
items from the platform's own toggle state, and `f5:navbar-state` from the
navbar's classes. A component that emits these itself marks its element with
`data-f5-emits="lifecycle"` (or `"navbar-state"`) and the bridge leaves it
alone; the built-in dialogs, drawers and navbar already do.

## Component APIs

| API | Methods |
| --- | --- |
| `F5Navbar` | `setState(nav, 'is-dirty' \| 'is-bulk', on)` |
| `F5Shape` | `refresh(root)` (after changing a carved element's size by script), `active()`, `toPath(shape, w, h)` |
| `F5Menu` | `open(trigger)`, `close()`, `outline(…)`, `pathOf(…)` |
| `F5Forms` | `init(root)`, `openSelect(trigger)`, `openDate(trigger)` |
| `F5Overlay` | `open(dialog)`, `close(dialog, returnValue)`, `openPopover(trigger)`, `tooltip.show(el)`, `tooltip.hide()`, `refresh(root)` |
| `F5Table` | `selected(table)`, `clear(table)`, `sort(th, direction)`, `refresh(table)` |
| `F5Pager` | `render(nav, { page, pages })`, `pagesFor(page, pages)` |
| `F5Charts` | `mount(el)`, `update(el, data)`, `refresh()` |
| `F5ScrollFade` | `refresh(root)`: watch strips added after load (tabs, table wraps, segmented, figure bodies) |
| `F5.toast` | see [Feedback and states](components/states.md#toasts) |

## Data attributes

| Attribute | Script | Meaning |
| --- | --- | --- |
| `data-f5-accent` | CSS | accent theme on `<html>` |
| `data-f5-credit="off"` | CSS | on `<html>`: hide the "Built on Framework5" notice (`F5.credit(false)` sets it) |
| `data-f5-bg`, `data-f5-bg-tone`, `data-f5-grain` | CSS | [backgrounds](backgrounds.md) |
| `data-f5-open="id"` / `data-f5-close` | framework5.js, overlays.js | open / close a dialog or drawer |
| `data-f5-guard="formId"` | framework5.js | the navbar's unsaved-changes guard |
| `data-f5-unsaved-count`, `data-f5-plural` | framework5.js | the save prompt's count and plural "s" |
| `data-f5-align` | menu.js | menu alignment: `start`, `end`, `center` |
| `data-value`, `data-keywords`, `data-short` | menu.js, forms.js | item values, extra search words, short trigger label |
| `data-f5-min`, `data-f5-max`, `data-f5-week-start` | forms.js | date picker limits and week start |
| `data-f5-prefix`, `data-f5-suffix`, `data-f5-ticks` | forms.js | slider value format, step marks |
| `data-f5-max-size`, `data-f5-simulate` | forms.js | upload size limit, fake progress (demos) |
| `data-f5-confirm`, `data-f5-requires` | overlays.js | type-to-confirm |
| `data-f5-tooltip`, `data-f5-shortcut` | overlays.js | floating tooltip |
| `data-f5-sort`, `data-f5-sort-first`, `data-sort` | table.js | sortable columns |
| `data-f5-hide="md\|sm\|xs"` | table.js | on a `<th>`: hide that column at the breakpoint and below (copied to its cells) |
| `data-f5-scroll-fade` | framework5.js | fade the edge of any sideways-scrolling strip that has more |
| `data-f5-bulk-for`, `data-f5-bulk-action`, `data-f5-bulk-clear`, `data-f5-selected-count` | table.js | bulk prompt |
| `data-f5-pager`, `data-page`, `data-pages`, `data-href` | navigation.js | pager builder |
| `data-f5-chart`, `data-f5-spark` | charts.js | chart JSON, sparkline values |
| `data-f5-toast`, `data-f5-toast-text`, `-tone`, `-icon`, `data-f5-duration` | toast.js | toasts from markup |
| `data-f5-lines`, `data-f5-mark`, `data-f5-diff`, `data-f5-copy`, `data-f5-embed` | content.js | code blocks, video |
| `data-f5-emits` | events.js | tells the bridge a component emits its own events |
| `data-f5-shape-polyfill` | shape.js | on `<html>`: set while `shape.js` is drawing outlines; set it yourself to force it on (testing) |

## Writing a new component

1. Style it from existing pieces (see [Design language](design-language.md)).
2. Put its CSS in a new file in `framework5/`, import it in `framework5.css`.
3. If it needs JavaScript, add a script that runs once the DOM is ready, emits
   with `F5.emit(el, 'name', detail)`, exposes a small `window.F5Thing` API
   and works without the other optional scripts where it can.
4. Add it to `SCRIPTS` in `tools/build.mjs` in load order; the tests check
   that every script and stylesheet is in the bundle.
5. Add a test in `tests/browser.test.mjs` and a page to this guide.
