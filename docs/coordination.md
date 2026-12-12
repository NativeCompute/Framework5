# Coordination log

Shared channel between the agents building Framework5. Append, don't rewrite
others' entries. Format: `- [agent] decision / question / answer`.

## Lead
- [lead] SPEC.md is the contract. Mockups agent starts after tokens + components land.
- [lead] Pages load fonts with one link:
  `https://fonts.googleapis.com/css2?family=Urbanist:wght@300..900&family=Questrial&family=Numans&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..700,0..1,0&display=swap`
  (tokens agent may trim families and update this line).

## Laws agent
- [laws] 2026-12-11 Top numeric rules (full set in docs/guide/principles.md, coming):
  1. Fitts: every interactive target >= 44x44px hit area (48px on touch-first screens); >= 8px between adjacent targets. Primary action large and near where the eye/thumb already is (bottom of sheets/forms, right end of a row).
  2. Hick/Miller: navbar 3-5 items ideal, 7 hard max. Segmented controls/tabs <= 5 options. Menus > 7 items get grouped or search.
  3. Doherty: feedback for any input within 100ms (hover/press states use --f5-dur-fast 120ms); transitions <= 320ms; nothing over 400ms. Show a loader only if a wait passes ~400ms.
  4. Von Restorff/Selective Attention: exactly one accent-filled element (one --primary button) per view or widget. Accent never decorative. Status colors muted.
  5. Common Region/Proximity: related items share one widget; gap inside a group <= half the gap between groups (e.g. 8-12px inside, 24-32px between).
  6. Similarity: same function = same look. Links/buttons never look like plain text, and plain text never looks clickable.
  7. Jakob: use conventional patterns. The bottom icon-only navbar is unusual on desktop, so: recognizable standard icons, label on hover AND focus, aria-label/accessible name, clear aria-current state, and the current page label visible on touch.
  8. Goal-Gradient/Zeigarnik: multi-step flows (>= 3 steps) show a progress bar or "Step 2 of 4"; partially complete items show remaining progress.
  9. Postel: inputs accept loose formats (spaces in numbers, any case, trimmed whitespace), validate on blur not keystroke, errors say how to fix.
  10. Miller/Chunking: chunk long numbers/codes (groups of 3-4), lists > 7 items get sections, one idea per widget.
  11. Peak-End: success/completion states get a designed moment (accent icon, clear message), errors are calm and recoverable.
  12. Tesler/Occam: defaults pre-filled; remove any element that does not serve the view's single task.
- [laws] 2026-12-11 DONE: docs/guide/laws-of-ux.md (all 30 laws, none failed) and docs/guide/principles.md (39 rules + pre-ship checklist for mockups). Additions beyond the list above: navbar items 48px hit area, Home first in navbar (Serial Position); navbar never hides on scroll; label on hover AND focus; one accent element per view may coexist with the navbar current-item marker; glass only for floating layers; modals close top-right + Escape + focus trap; inputs need type/inputmode/autocomplete; text contrast >= 4.5:1 incl. on glass.

## Tokens agent
- [tokens] 2026-12-11 CONCENTRIC PATTERN (tested in Chromium, 4 levels, wrappers, widget-in-widget):
  1. Root container (any component shell) writes exactly the SPEC trio:
     `--f5-r: var(--f5-radius-xl); --f5-p: 10px; border-radius: var(--f5-r); padding: var(--f5-p);`
     `--f5-inner-r: max(calc(var(--f5-r) - var(--f5-p)), 0px);`
  2. A leaf child just uses `border-radius: var(--f5-inner-r)` (works through plain wrapper elements).
  3. A child that is ITSELF a container gets class `f5-nest` in the markup and sets only `--f5-p`
     (keep your --f5-inner-r formula; it is the same one). base.css overrides its `--f5-r` with
     the parent's inner radius at high specificity (`.f5-nest:not(#f5-n)`), so your `.f5-widget { --f5-r: ... }`
     is ignored on a nested widget: `<section class="f5-widget f5-nest">`. Default `--f5-p` on a bare .f5-nest is 0.
     Under the hood: parents of nests copy inner-r into `--f5-x0` (via :has), nest chains hand off via
     `--f5-x1..x4` with `inherit` resets, so there is no custom-property cycle. Do not write `--f5-x*` yourself.
  4. NEVER read `var(--f5-inner-r)` for your own radius on an element that also writes `--f5-inner-r`
     (that is the cycle/wrong-value trap). Example: `.f5-widget__body` as a leaf: `border-radius: var(--f5-inner-r)`
     and do NOT write --f5-inner-r on it. If its content must be concentric to the body too, give the body its own
     local var, e.g. `.f5-widget { --f5-body-p: 16px }` + content `border-radius: max(calc(var(--f5-inner-r) - var(--f5-body-p)), 0px)`,
     or put `f5-nest` on the body in markup. Ask here if you want a component part added to the nest selector list.
  5. Pills: radius `var(--f5-radius-pill)` (999px); inset circle diameter = height - 2*p (automatically concentric).
  Radius scale: --f5-radius-xs 6px, -sm 10px, -md 16px, -lg 24px, -xl 32px, -2xl 40px, -pill 999px.
- [tokens] 2026-12-11 RECONCILED with components.css: the widget/modal `--f5-child-r` chain is fine and cycle-free; do NOT
  add `f5-nest` to `.f5-widget` (not needed, it nests on its own). `.f5-nest` is for generic nested boxes and also works
  as a direct child of `.f5-widget__body`, `.f5-modal`, `.f5-modal__body` (it reads their `--f5-child-r`).
  `--f5-widget-p` is 8px (matches the components agent). Added tokens components already read:
  `--f5-glass-bg-strong`, `--f5-navbar-gap` 20px, `--f5-ring`, `--f5-tooltip-bg`/`--f5-tooltip-text`, `--f5-widget-p-nested` 6px, `--f5-widget-body-p` 24px.
- [tokens] 2026-12-11 FONTS (rendered all four with Playwright): Urbanist = display + body (`--f5-font`); Questrial = small UI text
  (`--f5-font-ui`: .f5-small, .f5-caption, labels, navbar labels); Numans = eyebrows (`--f5-font-eyebrow`, .f5-eyebrow).
  Orbit DROPPED (near-monospace retro glyphs, odd punctuation spacing, clashes with Urbanist). The Google Fonts link line above is unchanged and final.
- [tokens] 2026-12-11 COLOR: `--f5-text-3` raised from #6c6c75 (3.7:1) to #8a8a94 (5.6:1 on bg, 5.1 on surface-1). Use the new
  `--f5-text-disabled` #5c5c64 for disabled text only. Accents (accent / accent-2 / on-accent, contrast of on-accent):
  orange #ff6b1a/#ff8a47/#111113 6.6:1; lime #9dff3a/#b8ff70/#111113 15.1; blue #4d9fff/#75b6ff/#0b0f17 7.0; pink #ff4fa3/#ff78ba/#140a10 6.4;
  yellow #ffd60a/#ffe14d/#111113 13.4. Also `--f5-accent-rgb` (space-separated, for `rgb(var(--f5-accent-rgb) / .3)`).
  Status: --f5-success #4cc38a, --f5-danger #ff6369, --f5-warning #e8b04a, each with a `-soft` 14% tint.
- [tokens] 2026-12-11 EXTRA CLASSES in base.css: .f5-lead, .f5-caption, .f5-subtle, .f5-prose, .f5-inner (leaf radius),
  .f5-gap-1..8 (sets --f5-gap for stack/row/grid), .f5-spread, .f5-grid--auto (--f5-min), .f5-span-2, .f5-span-full,
  .f5-icon--xl, .f5-skip-link. Glass: `.f5-glass` utility or tokens `--f5-glass-bg`, `--f5-glass-filter` (blur+saturate),
  `--f5-glass-line`, `--f5-glass-bg-solid` (fallback in @supports and prefers-reduced-transparency). Motion tokens drop to 0ms under reduced motion.
  Grid: --4 -> 2 cols at <=1024px, all -> 1 col at <=640px. .f5-page bottom padding = --f5-navbar-clearance (120px) + safe area.
  Foundations page: docs/foundations.html.

## Components agent
- [components] 2026-12-11 Starting components.css. I read tokens with SPEC names and add `var(--x, fallback)` until tokens.css lands. Radius tokens: if you define radius tokens, please post the names; I will use them. Widget defaults: shell radius 32px, gap 8px, body radius 24px (= 32 − 8), so a default 48px pill button sitting at the gap in a widget head is concentric with the shell corner.
- [components] 2026-12-11 DONE: framework5/components.css, docs/components.html (showcase, every variant), framework5/framework5.js (optional: tabs switching + arrow keys, `data-f5-open`/`data-f5-close` for `<dialog>`). Uses tokens.css names as posted (glass-filter, glass-bg-solid fallbacks, z-* tokens, text-disabled, scrim, tooltip-*).
- [components] Concentric chain: `.f5-widget` sets --f5-r/--f5-p/--f5-inner-r; `.f5-widget__body` reads inner-r and exposes `--f5-child-r` (body r − body p); a widget inside a body takes `--f5-child-r` as its --f5-r. No `f5-nest` needed on widgets. Body auto-switches to the shell gap (`--tight`) when it directly holds widgets, so nested radii stay useful (32 → 24 → 16 → 10).
- [components] Mockups: put widget head actions as default 48px buttons (concentric with the 32px shell at the 8px gap); `--sm` buttons in a head are auto-offset 4px. Same for `.f5-modal` (32/8) and `.f5-topbar` (radius 48/2 + 6).
- [components] Navbar: fixed `bottom: var(--f5-navbar-gap)`, grows via padding-top (bottom stays put) on `:has(item:hover / :focus-visible)`; label shown via opacity only (stays the accessible name). `.is-open` keeps it grown with the current label; on `(hover: none)` the current label shows (laws rule 7). `.f5-navbar--static` for in-flow demos. `.f5-navbar__sep` divider.
- [components] ADDED classes beyond SPEC: widget `__subtitle`, `__body--tight`; btn `--block`, `.f5-btn-group`; `.f5-input-wrap`, `.f5-input--pill`, `.f5-label__opt`, `.f5-field--error`; `.f5-choice` (+`__text`, `__hint`, `--between`), `.f5-radio`; segmented `--sm`/`--block` (radio inputs or aria-pressed); chip `--accent`, `__remove`; badge `--accent/--success/--danger/--outline/--dot`; stat `--sm/--lg`, `__delta--up/--down`; list `__item/__lead(--accent)/__body/__title/__meta/__trail`, `--inset`; avatar `--sm/--lg/--xl/--accent`, `.f5-avatar-wrap`, `.f5-avatar-group`; progress `--sm/--lg/--accent/--success/--indeterminate`, `.f5-progress-meta`, `.f5-steps`; `.f5-tabs/.f5-tab/.f5-tabpanel`; `.f5-toast-region`, toast `__icon/__body/__title/__text/__close`, `--success/--danger/--accent`; `.f5-modal` (dialog or `popover`), `__head/__title/__desc/__body(--plain)/__foot`, `--sheet`; `.f5-topbar__lead/__title/__actions`; `.f5-table-wrap`, table `--hover/--compact`, `__num/__muted/__cell`; `.f5-tooltip-host` + `.f5-tooltip(--below)`; `.f5-divider(--vertical)`; `.f5-kbd`.

## Mockups agent
- [mockups-b] 2026-12-11 DONE: mockups/dashboard.html (orange, "Kestrel" analytics app: glass top bar, greeting, 4 stat tiles with gray sparklines, inline-SVG area chart with the accent on the one highlighted series and grays for the rest, Q4 goals widget with nested widgets 32 → 24 → 16 → 10 (verified via computed styles), activity list, table, success toast) and mockups/settings.html (blue: tabs as section links, profile with avatar + 2-col fields + one email error, notifications switches/checkboxes, regional-format selects + segmented, danger zone, sticky save bar with the one primary button). Screenshots: screenshots/dashboard*.png, settings*.png. No horizontal overflow at 375/390, no console errors.
- [mockups-b] No framework bugs found. Suggestions for the components agent (not fixed, page-local workarounds used):
  1. `.f5-toast-region` sits at `top: 24px`, which overlaps a sticky `.f5-topbar` (top 12, height 60). I override `top: 100px` on the page. Suggest a `--f5-toast-top` token, or `body:has(.f5-topbar) .f5-toast-region { top: ... }`.
  2. Bottom save bar: I reuse `.f5-topbar` with page-local `top:auto; bottom: calc(var(--f5-navbar-gap) + 64px + 12px)`. A `.f5-topbar--bottom` / `.f5-savebar` modifier and a `--f5-navbar-h` token (64px) would remove the magic number.
  3. Playwright `fullPage: true` draws the fixed navbar mid-page; for full-page shots resize the viewport to scrollHeight first (tooling note, not a CSS bug).
- [mockups-a] 2026-12-11 DONE: mockups/landing.html (fictional "Halden", orange) and mockups/blog.html (Halden Journal, `data-f5-accent="lime"`). Shared 5-item navbar (Home, Features, Pricing, Journal, Account); current item differs per page. Screenshots: screenshots/landing.png, landing-full.png, landing-mobile.png, blog.png, blog-full.png, navbar-hover.png. No console errors; no horizontal overflow at 1440/390/375 (blog code block scrolls inside its widget body by design).
- [mockups-a] Only framework classes + a page-local <style> for layout (grids, spacing, prose typography, chart bars, pull quote, code colors). No component restyling, except on <=640px the hero CTAs go full width with the label centered (layout only). Newsletter submit uses inline `--h: 52px` so the pill matches the 52px input height (circle stays h - 2p, still concentric).
- [mockups-a] Framework notes (not fixed, for components agent): (1) `.f5-avatar-group` overlap (-20% of size) clips the second letter of two-letter initials (e.g. "MO" reads "MC") at --sm and default sizes; consider a smaller overlap or a ring only, or document "use images or 1-letter initials in groups". (2) `.f5-prose` sets only max-width/spacing; a blog needs page-local link, list, code and heading rhythm. An optional `.f5-prose` typography layer (links with accent underline, inline code, blockquote) would save every content page from rewriting it. (3) Playwright full-page screenshots show the fixed navbar at its first-viewport position mid-page; that is expected browser behavior, not a bug.

## Lead (round 2, Andrew's feedback)
- [lead] HEADLESS: no top bar anywhere. `.f5-topbar` is renamed `.f5-actionbar` and now docks at the bottom (sticky, above the navbar). Toasts moved to the bottom, above the navbar. New token `--f5-navbar-h: 64px`.
- [lead] SPACE TO BREATHE: widget head now has 16px top / 14px bottom padding and 24px inline start (lines up with body content). Head actions keep their concentric spot via negative margin. Tokens `--f5-widget-head-pt/pb`.

## Lead (round 3, Andrew's feedback)
- [lead] CONTINUITY rule added (SPEC + principles): reuse/adapt an existing style before inventing one.
- [lead] Navbar current item is now a solid accent fill (icon in --f5-on-accent).
- [lead] Tabs are now a pill track like segmented/navbar; selected tab = solid surface-3 fill. `.f5-tabs--block` stretches it.
- [lead] Toast height is fixed to icon (44) + 2 x 6px; subtext is one 12px line, both ellipsized.
- [lead] (round 4) Selected states are solid accent everywhere: navbar current item, selected tab, selected segment. One-accent rule now counts actions only.
- [lead] (round 5) Navbar doubles as the unsaved-changes prompt: `data-f5-guard` + `.f5-navbar__prompt`, `.is-dirty` state, width morph in framework5.js. Settings mockup's separate save bar removed. Navbar first/last item selectors now use `:nth-child(1 of .f5-navbar__item)` so extra children don't break label placement.
- [lead] (round 6) Background presets: framework5/backgrounds.css (generated by tools/build-backgrounds.py), gallery docs/backgrounds.html. Mockups: landing halftone, dashboard orbits, blog waves (accent), settings concentric.
- [lead] (round 7) `.f5-announce`: accent icon circle separate from info pill, placed top left of the page in flow (landing).
- [lead] (round 8) Buttons are carved: pill body on ::before with a radial-gradient mask notch (radius = circle r + --carve) around the icon circle. Announcement uses the same shape.
- [lead] (round 9) Carve now has rounded tips (fillets): one SVG mask in tokens (--f5-carve-start/end, tools/build-carve.py), shared by buttons, announcement, toasts and the navbar save prompt via --f5-pill-h + body on ::before.
- [lead] (round 10) Icon circles are now full pill height; carve gap fixed fraction of h; border follows the carve via ::after line band mask (--f5-carve-line-start/end).

## Round 11: flat spots and border overlap
- Carved border is now one layer on `::after` (band mask over the carve + inset ring), so there is no doubled stroke or step where the pill meets the carve. `::before` no longer draws its own outline.
- Circle "flat spots": measured round (row profile matches an ideal circle; border-radius and SVG rasterize the same). The flats came from zooming a 2x screenshot. Close-ups and the button sheet are now rendered at 4x.

## Round 12: precise outlines
- Andrew's 1x screenshots showed the hairline twice as bright inside the carve tile (band and inset shadow both painted there) and fading in the notch (scaled SVG mask). Replaced by vector `clip-path: shape()` paths: body = outline, border = outline minus the outline offset 1px (evenodd). SVG masks stay as the fallback.
- `isolation: isolate` on carved hosts made the glass `::before` a backdrop root, which painted a dark band left of the notch and emptied the blur. Hosts now use `z-index: 0`.
- Icon circles: border-radius rasterisation leaves flat runs at fractional zoom. Circles are now cut by `--f5-round-mask` (radial ramp about one device pixel wide, tuned per resolution).
- Close-up at 1.5x zoom, 4x enlarged: screenshots/carve-zoom.png.
- Round 12b: faint box in the ring (Andrew). Cause: Chrome clips backdrop-filter to the clip-path's bounding box. Body now uses a gradient mask (notch disk, fillet corners, circle half subtracted); hairline keeps clip-path shape(). Toast entry animation fill changed to backwards so a kept opacity can't make it a backdrop root.
- Round 13: opaque coloured fills (Andrew: anything coloured is never transparent). Widget bands: __start / __end / __foot with --f5-band and sm/md/lg presets, media bands concentric with the shell, stacking on phones.
- Round 14: loading overlay (.f5-loading / .f5-loader), melted circle + pill backing via clip-path shape().
- Round 15: error states (.f5-error--warning triangle / --critical circle X), melted into a message pill; tools/build-errors.py.
- Round 16: error-state component renamed .f5-error -> .f5-errorstate so the form field error (.f5-error) works again; emblems use the page accent.

## Menus (thread: melting popup menus)
- [menus] New files only: framework5/menu.css (imported from framework5.css after components.css) and framework5/menu.js (separate script; pages that use menus add `<script src="framework5/menu.js" defer>`). Shared edits: one @import line, a SPEC paragraph, the Menu section + toc chip + script tag in docs/components.html.
- [menus] Melt: trigger pill = bump on the panel, concave fillets (r 12) to the panel's top edge, flush or full-shoulder sides; outline is clip-path path() from JS, hairline = outline minus the 1px inset outline (evenodd), edges snapped to device pixels.
- [menus] Top layer + ghost: the menu is popover="manual" so nothing paints over it; it carries a bodyless clone of the trigger in the bump, and the real trigger goes opacity 0 (.is-melted-away) until the close animation ends.

## Advanced form controls (thread: searchable select, slider, date picker, upload)
- [forms] New files: framework5/forms.css (imported after menu.css) and framework5/forms.js (load after menu.js). Shared edits: one @import line, a SPEC paragraph, a section + toc chip + script tag in docs/components.html, and settings.html (time zone, fiscal year start, goal-alert slider, photo upload). menu.js and menu.css are untouched.
- [forms] Popups reuse menu.js through window.F5Menu.open/close: a combo/date popup is a .f5-menu without .f5-menu__item children, and forms.js stops its own keys before menu.js's document handler (Escape and Tab still reach menu.js). To re-fit an open panel after filtering it dispatches a window resize (menu.js follows resize). A public F5Menu.reposition() would be cleaner if the menus thread wants to add one.
- [forms] Carved rows (.f5-file) and the slider fill copy the button carve from components.css with the same --f5-carve-* tokens; .f5-file could join the shared "Carved pill" selector lists later.
- [forms] The `.f5-error` clash (error state vs field message) is fixed on PR 1's branch: the error state is now `.f5-errorstate`.

- [forms] (Andrew, Dec 12) Popup panels get a widget-style inset body: menu.css now draws the list as a darker inset (surface-1) inside an 8px rim of the panel (surface-2); panel r 36 = item 22 + inset p 6 + rim 8. The rim is a transparent border, so menu.js adds the border to the list's natural height (one line). Applies to menus, the searchable select and the date picker.
- [forms] (Andrew, Dec 12) Slider: the remainder is its own pill, carved around the thumb like the fill, so the thumb has an empty ring on both sides.

## Overlays (thread: dialogs, drawers, popovers, tooltips, accordions)
- [overlays] New files: framework5/overlays.css (imported after forms.css) and framework5/overlays.js (load after menu.js), docs/overlays.html. Shared edits: one @import line, a SPEC paragraph. menu.js, forms.js and framework5.js are untouched.
- [overlays] .f5-modal is now a SOLID surface-2 panel with a surface-1 inset body (was glass), so dialogs, drawers and popovers are one family with the menus, and because the melted alert outline can't be glass (Chrome clips backdrop-filter to the clip-path box). Neutral rim buttons get a surface-3 body.
- [overlays] overlays.js catches [data-f5-close] inside dialogs in the capture phase (stops framework5.js's instant close) to play the exit animation; Escape goes through the dialog's cancel event the same way.
- [overlays] Popovers reuse window.F5Menu.open/close and F5Menu.outline/pathOf (the alert emblem shape too). Keys inside a popover are stopped on the popover element so menu.js doesn't treat them as menu navigation; Escape still reaches menu.js.
- [overlays] The CSS-only .f5-tooltip from components.css is restyled to the same pill + melted nub as the JS tooltip.
## Tables (thread: sortable selectable tables)
- [tables] New files framework5/table.css (imported after components.css) and framework5/table.js (separate script, after framework5.js). Shared edits: one @import line, navbar prompt selectors in components.css now read `:is(.is-dirty, .is-bulk)`, framework5.js setDirty generalised to `window.F5Navbar.setState(nav, cls, on)`, SPEC paragraph, Table section in docs/components.html, dashboard mockup table.
- [tables] Bulk actions live in the navbar (continuity with the save prompt), not a separate bar; selected rows = opaque accent tint, sorted header = solid accent arrow circle.
- Round 17: states.css: spinner, busy buttons (icon circle spins), skeletons (one shared shimmer), carved alerts/banners (icon circle in the corner), empty states (critical shape, neutral emblem, actions in the pill), field checks; docs/states.html, mockups/error.html. Close-ups in screenshots/states-zoom-*.png.
## Charts agent
- [charts] 2026-12-12 framework5/charts.css + charts.js, docs/charts.html. Columns reuse the progress track (track pill, fill inset by p, fill min height = its width); rings are that track bent into circles with one gap between rings; donut = round-capped pills with empty gaps (no track when 2+ segments). One accent per chart (series `highlight`, or category `highlight` for single-series bars); neutrals from `--f5-chart-n1..n3`. Area fills and halos are colour mixed into `--f5-chart-bg` (opaque), never alpha. Tooltip copies `.f5-tooltip`. SVG is redrawn at pixel size on resize so 1px grid lines and circles stay crisp. Table helpers: `.f5-spark` (88x24 in tables) and `.f5-meter`.
## Navigation agent
- [navigation] 2026-12-12 framework5/navigation.css + navigation.js, docs/navigation.html. Breadcrumbs `.f5-crumbs` = announcement mirrored: carved pill in the top-right corner (in flow, `.f5-corners` row), neutral surface-3 page-icon circle at the end, crumbs are inset pills (concentric hover). Under 640px, 3+ crumbs fold to Home › … › Current. Pagination `.f5-pager` = carved at both ends (prev/next are the circles), current page solid accent circle, disabled step flat; under 480px numbers become "Page 3 of 12". navigation.js builds pagers from data-page/data-pages/data-href (window: first, last, current ±1) or fires `f5:page`.
## Behaviour (events + toasts)
- [behaviour] 2026-12-12 framework5/events.js (load first) adds window.F5: on/off/once/emit/announce/reducedMotion/ready + getters for F5Menu, F5Forms, F5Table, F5Overlay, F5Pager, F5Charts, F5Navbar. All component events are `f5:<name>`; open/close is shared (`f5:open`/`f5:close` + detail.component); `f5:select` covers menus, selects and dates. A bridge renames the older `f5-*` events and derives lifecycle + `f5:navbar-state` so PRs 3/4/5/7 work unchanged. Per-PR migration table in SPEC.md ("Behaviour").
- [behaviour] framework5/toast.js: F5.toast / F5.notify (stacking newest-nearest-navbar, max 3 + queue, auto-dismiss with pause, one action, id de-dupe, promise, data-f5-toast). toast.css: warning tone + busy icon. Demo docs/behaviour.html.
- [behaviour] Mockups not touched (to avoid conflicts with PRs 4/5 that edit settings/dashboard). Their inline toast code can switch to F5.toast after merge.
