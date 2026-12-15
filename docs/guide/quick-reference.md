# Quick reference

Everything you need to build a Framework5 page on one page: the rules, the
skeleton, every component's markup, the tokens and the JavaScript API. Written
so a person or an AI agent can work from it alone; follow the links for detail.
Every class and token named here is checked against the framework by the tests.

## The rules (don't break these)

1. **Headless.** Nothing pinned to the top of the page: no header, no top bar.
   The floating bottom navbar (`.f5-navbar`) is the only navigation. Sticky
   actions go in `.f5-actionbar`; unsaved changes and bulk actions morph the
   navbar; notifications are toasts above the navbar; "what's new" and
   breadcrumbs sit in the flow in `.f5-corners`.
2. **One accent per view.** At most one accent-filled action (one
   `.f5-btn--primary`, or one `.f5-widget--accent`). Selected states (navbar
   current page, selected tab/segment, checked item) are also solid accent;
   that's allowed. Never use the accent for decoration.
3. **Concentric corners.** Inner radius = outer radius − gap. Never invent a
   nested radius: use components, `.f5-nest` or `var(--f5-inner-r)`.
4. **Continuity.** Reuse an existing component for anything already styled.
   Don't invent new looks; don't write one-off CSS for buttons, pills, cards,
   menus or inputs.
5. **Opaque colour.** Coloured fills are never transparent: mix with
   `color-mix(in oklab, <colour> N%, var(--f5-surface-1))`. Only neutral glass
   is translucent, and only for floating layers.
6. **Space to breathe.** Use `--f5-space-*` (4, 8, 12, 16, 24, 32, 48, 64, 96,
   128). Inner gaps at most half the outer gaps. Text ≥ 16px from its shape's
   edge (24 in widget bodies).
7. **Icons with labels are carved pills.** Use `.f5-btn` + `.f5-btn__icon`
   (or the component's own `__icon`); the carve is automatic. Don't draw your
   own icon circles.
8. **Accessibility.** Visible labels on inputs, `aria-label` + tooltip on
   icon-only buttons, `aria-hidden="true"` on icons, `aria-current="page"` on
   the current page, 44px hit areas, `aria-label` on charts.
9. **Breakpoints** only at 420 / 480 / 640 / 1024 / 1280px
   (`--f5-bp-xs/sm/md/lg/xl`), written `(max-width: N)` or `(min-width: N+1)`.
10. **"Built on Framework5"** shows at the top middle by default. Keep it
    unless the site owner asks to remove it: `<html data-f5-credit="off">` or
    `F5.credit(false)`.
11. **Motion** ≤ 320ms (`--f5-dur-*`), nothing over 400ms, honour reduced motion.

## Page skeleton

With npm (`npm install framework5`), import `framework5/css` and `framework5/js`
instead of linking `dist/`.

```html
<!doctype html>
<html lang="en" data-f5-accent="orange">            <!-- orange | lime | blue | pink | yellow -->
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Page</title>
  <link rel="stylesheet" href="dist/framework5.min.css">   <!-- dist/fonts/ must sit next to it -->
  <script src="dist/framework5.min.js" defer></script>
</head>
<body class="f5-page">                                <!-- optional: data-f5-bg="halftone" -->
  <a class="f5-skip-link" href="#main">Skip to content</a>
  <div class="f5-container">
    <div class="f5-corners">…announcement… …breadcrumbs…</div>
    <main id="main" class="f5-stack f5-gap-6">
      <h1 class="f5-h1">Title</h1>
      <div class="f5-grid f5-grid--3 f5-gap-5">…widgets…</div>
    </main>
  </div>
  <nav class="f5-navbar" aria-label="Primary">…</nav>
</body>
</html>
```

Using the sources instead: `framework5/framework5.css` and the scripts
`events, shape, framework5, menu, forms, overlays, table, navigation, charts, toast,
content` (`.js`, all `defer`, in that order, only the ones you need).

## Components at a glance

| Need | Markup | JS | Guide |
| --- | --- | --- | --- |
| Card / container | `section.f5-widget > header.f5-widget__head > h2.f5-widget__title` + `div.f5-widget__body` | | [widget](components/widget.md) |
| Button | `button.f5-btn > span.f5-btn__icon > span.f5-icon` + `span.f5-btn__label` | | [buttons](components/buttons.md) |
| Navigation | `nav.f5-navbar > a.f5-navbar__item > span.f5-navbar__label + span.f5-icon` | | [navbar](components/navbar.md) |
| Save prompt | `nav.f5-navbar[data-f5-guard=formId] > div.f5-navbar__prompt` | framework5 | [navbar](components/navbar.md#the-save-prompt-unsaved-changes) |
| Sticky actions | `div.f5-actionbar > p.f5-actionbar__title + div.f5-actionbar__actions` | | [navbar](components/navbar.md#action-bar) |
| Text field | `div.f5-field > label.f5-label + input.f5-input + p.f5-hint` | | [forms](components/forms.md) |
| Switch / checkbox / radio | `label.f5-choice > input.f5-switch[role=switch]` / `.f5-check` / `.f5-radio` | | [forms](components/forms.md#switch-checkbox-radio) |
| Segmented | `fieldset.f5-segmented > label.f5-segmented__item > input[type=radio]` | | [forms](components/forms.md#segmented-control) |
| Searchable select | `button.f5-picker[aria-controls]` + `div.f5-menu.f5-combo[popover=manual]` | menu, forms | [forms](components/forms.md#searchable-select) |
| Date picker | `button.f5-picker` + `div.f5-menu.f5-datepicker[popover=manual] > input[hidden]` | menu, forms | [forms](components/forms.md#date-picker) |
| Slider | `div.f5-slider > input.f5-slider__input[type=range] + span.f5-slider__fill + span.f5-slider__thumb > span.f5-slider__value` | forms | [forms](components/forms.md#slider) |
| Upload | `div.f5-upload > label.f5-upload__zone > input.f5-upload__input[type=file]` + `ul.f5-upload__files` | forms | [forms](components/forms.md#file-upload) |
| Dropdown menu | `button[aria-haspopup=menu][aria-controls]` + `div.f5-menu[popover=manual] > div.f5-menu__list[role=menu] > button.f5-menu__item` | menu | [menus](components/menus.md) |
| Dialog | `button[data-f5-open=id]` + `dialog.f5-modal > .f5-modal__head/__body/__foot` | framework5, overlays | [overlays](components/overlays.md#dialog) |
| Confirm destructive | `dialog.f5-modal.f5-modal--alert.f5-modal--danger[role=alertdialog] > .f5-modal__emblem` | overlays | [overlays](components/overlays.md#alert-dialog) |
| Side panel | `dialog.f5-drawer > .f5-drawer__head/__body/__foot` | overlays | [overlays](components/overlays.md#drawer) |
| Popover | `button[aria-haspopup=dialog]` + `div.f5-menu.f5-popover[popover=manual] > div.f5-menu__list > .f5-popover__body` | menu, overlays | [overlays](components/overlays.md#popover) |
| Tooltip | `[data-f5-tooltip="Text"]` (or CSS: `span.f5-tooltip-host > … + span.f5-tooltip[role=tooltip]`) | overlays | [overlays](components/overlays.md#tooltips) |
| Accordion | `div.f5-accordion > details.f5-accordion__item > summary.f5-accordion__head` | overlays | [overlays](components/overlays.md#accordion) |
| Tabs | `div.f5-tabs[role=tablist] > button.f5-tab[role=tab]` + `div.f5-tabpanel` | framework5 | [data display](components/data-display.md#tabs) |
| Chip / badge | `.f5-chip`, `.f5-badge` (`--accent`, `--success`, `--danger`, `--outline`, `--dot`) | | [data display](components/data-display.md) |
| Big number | `div.f5-stat > .f5-stat__label + .f5-stat__value + .f5-stat__delta--up` | | [data display](components/data-display.md#stat) |
| List | `ul.f5-list > li > a.f5-list__item > .f5-list__lead + .f5-list__body + .f5-list__trail` | | [data display](components/data-display.md#list-rows) |
| Avatar | `.f5-avatar`, `.f5-avatar-group` | | [data display](components/data-display.md#avatar) |
| Progress | `div.f5-progress[role=progressbar][style="--value:60%"] > div.f5-progress__fill` | | [data display](components/data-display.md#progress) |
| Table | `div.f5-table-wrap > table.f5-table`; sorting `th[data-f5-sort]`; selection `.f5-table--select` + `.f5-table__select` cells | table | [tables](components/tables.md) |
| Bulk actions | `div.f5-navbar__prompt.f5-navbar__prompt--bulk[data-f5-bulk-for=tableId]` inside the navbar | table | [tables](components/tables.md#bulk-actions) |
| Chart | `figure.f5-chart[aria-label][data-f5-chart='{"type":"line",…}']` | charts | [charts](components/charts.md) |
| Sparkline / meter / bar list | `svg.f5-spark[data-f5-spark="1,2,3"]`, `.f5-meter`, `.f5-barlist` | charts (spark) | [charts](components/charts.md) |
| What's new | `a.f5-announce > .f5-announce__icon + .f5-announce__body` | | [navigation](components/navigation.md#announcement) |
| Breadcrumbs | `nav.f5-crumbs > ol.f5-crumbs__list` + `.f5-crumbs__icon` | | [navigation](components/navigation.md#breadcrumbs) |
| Pagination | `nav.f5-pager[data-f5-pager][data-page][data-pages][data-href]` | navigation | [navigation](components/navigation.md#pagination) |
| Notification | `F5.toast.success('Saved')` or `button[data-f5-toast="Saved"]` | toast | [states](components/states.md#toasts) |
| Inline message | `div.f5-alert.f5-alert--warning > .f5-alert__icon + .f5-alert__body` | | [states](components/states.md#alerts-and-banners) |
| Loading | `.f5-spinner`, `button.f5-btn[aria-busy=true]`, `.f5-skeleton`, `.f5-loading > .f5-loader` | | [states](components/states.md) |
| Empty / error | `div.f5-errorstate.f5-errorstate--empty` / `--warning` / `--critical` | | [states](components/states.md#error-and-warning-states) |
| Article text | `article.f5-prose` | | [content](components/content.md#prose) |
| Code block | `figure.f5-widget.f5-code` with `button.f5-code__copy[data-f5-copy]` | content | [content](components/content.md#code-block) |
| Quote / figure / video | `.f5-quote`, `.f5-pullquote`, `.f5-figure`, `.f5-video` | content (video) | [content](components/content.md) |
| "Built on Framework5" notice | on by default; off: `html[data-f5-credit="off"]` | (`F5.credit(false)`) | [getting started](getting-started.md#the-built-on-framework5-notice) |
| Background | `body[data-f5-bg="halftone|concentric|waves|orbits|dots|aurora"]` | | [backgrounds](backgrounds.md) |

### Modifiers you'll use most

- Buttons: `--primary`, `--ghost`, `--danger`, `--sm`, `--lg`, `--icon` (icon
  only, needs `aria-label`), `--icon-end`, `--block`.
- Widgets: `--flush`, `--accent`, `--glass`; bands `__start`, `__end`,
  `__foot`, `.f5-band--sm/md/lg`, `.f5-band--media`.
- Layout: `.f5-stack`, `.f5-row`, `.f5-spread`, `.f5-gap-1…8`, `.f5-grid`,
  `.f5-grid--2/3/4/auto`, `.f5-span-2`, `.f5-span-full`,
  `.f5-hide-below-sm/md/lg`, `.f5-only-below-sm/md/lg`.
- Type: `.f5-display`, `.f5-h1…h4`, `.f5-lead`, `.f5-body`, `.f5-small`,
  `.f5-caption`, `.f5-eyebrow`, `.f5-muted`, `.f5-subtle`, `.f5-num`.
- Icons: `<span class="f5-icon" aria-hidden="true">name</span>` (Material
  Symbols Rounded names), `.f5-icon--sm/lg/xl`, `.f5-icon--outline`.

## Tokens you'll use most

| Kind | Tokens |
| --- | --- |
| Surfaces | `--f5-bg`, `--f5-surface-1` (shell), `--f5-surface-inset`, `--f5-surface-2` (controls), `--f5-surface-3` (hover), `--f5-line` |
| Text | `--f5-text`, `--f5-text-2`, `--f5-text-3` |
| Accent | `--f5-accent`, `--f5-accent-2`, `--f5-on-accent`, `--f5-accent-soft` |
| Status | `--f5-success`, `--f5-danger`, `--f5-warning` (+ `-soft`) |
| Space | `--f5-space-1…10` = 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 |
| Radius | `--f5-radius-xs/sm/md/lg/xl/2xl/pill` = 6, 10, 16, 24, 32, 40, 999 |
| Type | `--f5-font`, `--f5-font-ui`, `--f5-font-eyebrow`, `--f5-fs-xs…5xl` |
| Motion | `--f5-dur-fast` 120, `--f5-dur` 200, `--f5-dur-slow` 320, `--f5-ease` |
| Floating | `--f5-glass-bg`, `--f5-glass-filter`, `--f5-shadow-float`, `--f5-navbar-h` |

All tokens: [tokens.md](tokens.md).

## JavaScript at a glance

```js
F5.on('select', e => …)                        // any f5:select on the page
F5.on('#menu-id', 'select', e => e.detail.value)
F5.emit(el, 'my-event', { … }, { cancelable: true })
F5.toast({ title, text, tone, icon, action, duration, id })
F5.below('md')                                 // viewport ≤ 640px
F5.credit(false)                               // hide the "Built on Framework5" notice
F5Navbar.setState(nav, 'is-dirty', true)
F5Overlay.open(dialog); F5Overlay.close(dialog, value)
F5Table.selected(table); F5Table.clear(table)
F5Charts.update(figure, data)
```

Events: `f5:open`, `f5:close`, `f5:beforeclose`, `f5:select`,
`f5:navbar-state`, `f5:action`, `f5:sort`, `f5:selectionchange`,
`f5:bulkaction`, `f5:page`, `f5:upload-add`, `f5:upload-remove`. Details:
[javascript.md](javascript.md).

## Common mistakes

| Don't | Do |
| --- | --- |
| a sticky header or top nav | navbar items, `.f5-corners`, `.f5-actionbar` |
| two primary buttons in one view | one `--primary`, others default or `--ghost` |
| `border-radius: 12px` on something inside a widget | `.f5-nest` / `var(--f5-inner-r)`, or a component |
| `rgba(accent, .2)` tints | `var(--f5-accent-soft)` or `color-mix(…, var(--f5-surface-1))` |
| your own icon-in-circle button CSS | `.f5-btn` with `.f5-btn__icon` |
| a custom dropdown or tooltip | `.f5-menu`, `.f5-popover`, `data-f5-tooltip` |
| a save bar for unsaved changes | `data-f5-guard` on the navbar |
| glass on content cards | glass only for floating layers |
| placeholder as the label | a visible `.f5-label` |
| an icon-only button with no name | `aria-label` + `data-f5-tooltip` |
| media queries at 768px | 420 / 480 / 640 / 1024 / 1280 |
| a CDN or Google Fonts link | the self-hosted fonts in the bundle |
| the menu's markup inside a `button` | the menu is a sibling element with `popover="manual"` and an `id` the trigger names in `aria-controls` |

## What the guide can't give you

The guide describes markup and rules precisely, but it has no pictures. To
see what a component looks like, open its showcase page (`docs/*.html`,
through `npm run serve`) or the renders in `screenshots/`. A full example page
built only from this guide is `tests/fixtures/guide-example.html`; the tests
check that it works.
