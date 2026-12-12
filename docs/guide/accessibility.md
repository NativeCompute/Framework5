# Accessibility and motion

Accessibility is built into the components; this page collects what they do
and what you still need to do in your markup. The pre-ship checklist in
[Principles](principles.md#pre-ship-checklist) is the final check.

## What Framework5 does for you

- **Focus.** Every interactive element gets a visible accent ring on
  `:focus-visible` (`--f5-focus-ring`): a gap in the page colour, then a 2px
  accent ring.
- **Hit areas.** At least 44×44px (`--f5-hit`); navbar items 52px.
- **Contrast.** Text tokens are checked: `--f5-text` 17.4:1 on the page,
  `--f5-text-2` 7.6, `--f5-text-3` 5.6; text on every accent at least 6.2.
- **Keyboard.** Menus, pickers, popovers, dialogs, drawers, tabs, tables,
  charts and toasts all work from the keyboard (each component page lists its
  keys). Dialogs trap focus and give it back; Escape closes overlays.
- **Screen readers.** The navbar's labels stay in the DOM as accessible names.
  Toasts, chart moves, upload progress and other changes are announced
  through one shared live region (`F5.announce`), once each. Charts have a
  hidden data table. Loading regions use `aria-busy`.
- **Reduced motion.** Under `prefers-reduced-motion: reduce`, durations drop to
  0 and animations run once; morphs (navbar, menus, dialogs, toasts) become
  fades; skeletons stop shimmering; the spinner turns slowly. Scripts check
  `F5.reducedMotion()`.
- **Reduced transparency.** Under `prefers-reduced-transparency: reduce`,
  glass becomes solid and backgrounds get fainter.
- **Print.** Backgrounds and grain are hidden.
- **Zoom and small screens.** Layouts work at 200% zoom and at 375px; tables
  scroll in their wrapper instead of the page.

## What you need to do

- Give every input a visible `<label>`; use placeholders only as format hints.
- Give icon-only buttons an `aria-label` and a tooltip.
- Mark icons `aria-hidden="true"`.
- Mark the current page with `aria-current="page"` (navbar, breadcrumbs,
  pager).
- Give every chart an `aria-label` that says what it shows.
- Use `role="status"` for information and `role="alert"` for errors on
  alerts, toasts and error states.
- Use the right `type`, `inputmode` and `autocomplete` on inputs.
- Keep a skip link (`.f5-skip-link`) as the first element of the page.
- Don't rely on colour alone: the accent element also differs by icon, size,
  position or weight.

## Motion rules

| Rule | Value |
| --- | --- |
| Feedback (hover, press) | `--f5-dur-fast` 120ms, state changes at once |
| Default | `--f5-dur` 200ms |
| Larger moves | `--f5-dur-slow` 320ms |
| Maximum | nothing over 400ms |
| Waits | under 400ms show nothing; to about 2s a skeleton or spinner; longer, a progress bar with a label |
| Never | pulsing or looping animation for emphasis; animated backgrounds |
