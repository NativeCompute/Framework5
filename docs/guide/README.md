# Framework5 guide

Framework5 is a dark-mode-first CSS design framework with optional vanilla
JavaScript. It is built around a handful of strict ideas: concentric corners,
pills carved around their icon circles, one accent colour per view, a floating
glass navbar at the bottom and nothing pinned to the top.

This guide documents every part of it. Pages show a "Built on Framework5" notice at the top middle by default; [turn it off](getting-started.md#the-built-on-framework5-notice) with `data-f5-credit="off"`.

Read it top to bottom once; after that,
jump straight to the component you need.

## Start here

| Page | What it covers |
| --- | --- |
| [Quick reference](quick-reference.md) | Everything on one page: the rules, page skeleton, every component's markup, tokens, JS API, common mistakes. Start here if you're an agent |
| [Getting started](getting-started.md) | Install, the files to link, the page skeleton, accent themes, the build |
| [Browser support](browser-support.md) | Which browsers, what older ones get, which visitor settings are handled |
| [Principles](principles.md) | The rulebook: ground rules, 39 numbered rules and the pre-ship checklist |
| [Laws of UX](laws-of-ux.md) | The research behind the rules (every law from lawsofux.com, applied to Framework5) |
| [Design language](design-language.md) | Concentric corners, carved pills, melted shapes, opaque colour, glass, headless layout |

## Foundations

| Page | What it covers |
| --- | --- |
| [Tokens](tokens.md) | Every custom property: colour, accent themes, type, spacing, radius, motion, focus, z-index, carve geometry |
| [Breakpoints and responsive](responsive.md) | `--f5-bp-*`, which component changes where, `F5.below()`, visibility helpers |
| [Layout, typography and icons](layout-and-type.md) | `.f5-container`, `.f5-stack`, `.f5-grid`, type classes, Material Symbols icons, glass, accessibility helpers |
| [Backgrounds](backgrounds.md) | The six background presets and how to tune them |
| [Brand and logo](brand.md) | The F5 mark, lockups, wordmark and when to use each file |

## Components

| Page | Components |
| --- | --- |
| [Widget](components/widget.md) | `.f5-widget`, head, body, bands, nesting |
| [Buttons](components/buttons.md) | `.f5-btn` and its variants, icon-only buttons, groups, busy state |
| [Navbar and action bar](components/navbar.md) | Floating navbar, save prompt, bulk prompt, `.f5-actionbar` |
| [Forms](components/forms.md) | Fields, inputs, select, switch, checkbox, radio, segmented, searchable select, date picker, slider, upload |
| [Menus](components/menus.md) | Popup menus that melt into their trigger |
| [Overlays](components/overlays.md) | Dialogs, alert dialogs, drawers, popovers, tooltips, accordions |
| [Data display](components/data-display.md) | Chips, badges, stats, list rows, avatars, progress, steps, tabs, dividers, kbd |
| [Tables](components/tables.md) | `.f5-table`, sorting, selection, bulk actions |
| [Charts](components/charts.md) | Line, area, columns, donut, rings, sparklines, bar lists, meters, legends |
| [Navigation](components/navigation.md) | Announcement, breadcrumbs, the corner row, pagination |
| [Feedback and states](components/states.md) | Toasts, alerts, banners, spinners, busy buttons, skeletons, loading overlay, error and empty states |
| [Content](components/content.md) | Prose, code blocks, quotes, pull quotes, figures, video |

## Behaviour

| Page | What it covers |
| --- | --- |
| [JavaScript and events](javascript.md) | The scripts, their load order, `window.F5`, every `f5:` event, every component API |
| [Accessibility and motion](accessibility.md) | Keyboard, focus, screen readers, reduced motion, contrast |

## Working on Framework5

| Page | What it covers |
| --- | --- |
| [Build, test and tools](build-and-test.md) | `npm run build`, the test suites, CI, the Python generators, fonts |

The live showcases (`docs/*.html`) and example pages (`mockups/*.html`) show
everything in this guide rendered. Open them through a local server
(`npm run serve`, then http://localhost:8080/docs/components.html).
