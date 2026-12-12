# Buttons

A button is a pill with a lighter circle at one end holding the icon. The
circle is as tall as the pill (inset by `p`), stands apart from it, and the
pill is **carved** around it: a round notch shares the circle's centre and
leaves an empty ring (see [Design language](../design-language.md#pills-with-icon-circles-carved)).

CSS only (`components.css`). The busy state is in `states.css`.

```html
<button class="f5-btn f5-btn--primary">
  <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">arrow_forward</span></span>
  <span class="f5-btn__label">Get started</span>
</button>
```

## Parts

| Class | Role |
| --- | --- |
| `.f5-btn` | the pill: 48px tall, 4px circle inset, 22px label padding |
| `.f5-btn__icon` | the icon circle (diameter `h − 2p`) |
| `.f5-btn__label` | the label |

A label-only button (no `__icon`) is a plain pill. Works on `<button>`, `<a>`
and `<label>`.

## Variants

| Class | Body | Circle | Use |
| --- | --- | --- | --- |
| default | `--f5-surface-2` | lighter surface-3 | most actions |
| `--primary` | accent | `--f5-accent-2`, `--f5-on-accent` ink | the view's one main action |
| `--ghost` | transparent | surface | low-emphasis actions (Cancel, Discard, close) |
| `--danger` | danger tone | | destructive actions; never the accent, never styled safer than the safe choice |

## Sizes and layout

| Class | Effect |
| --- | --- |
| `--sm` | 40px tall, 16px label padding, small text |
| `--lg` | 60px tall, 6px circle inset, 28px label padding |
| `--icon-end` | icon circle on the right |
| `--icon` | icon only: just the circle. Needs `aria-label` (and a tooltip) |
| `--block` | full width; the label stays centred |
| `.f5-btn-group` | wraps buttons with an 8px gap |

Every button keeps a hit area of at least 44px (`--f5-hit`).

## Hover

- The icon circle brightens and the glyph scales up a little (1.14x) in
  place. It doesn't move sideways.
- On a carved button, the hover colour (`--fill`) sweeps across the pill
  **from the icon's side**: left to right when the circle is at the start,
  right to left with `--icon-end`. It grows out from behind the circle as a
  pill of its own (round leading edge) with `--f5-ease` (ease-out) over
  `--f5-dur-slow`, and sweeps back the same way when the pointer leaves.
- A label-only pill just lifts its colour a touch.
- Reduced motion: the fill appears at once and the glyph doesn't scale.

The sweep is the `--f5-sweep` number (0 to 1, registered with `@property`)
on the pill's `::before`, so it costs no extra markup.

## Busy

`aria-busy="true"` on a button with an icon circle: the glyph fades and the
circle itself spins. The width doesn't change. Label-only buttons take an
`.f5-spinner--ink` before the label.

```html
<button class="f5-btn f5-btn--primary" aria-busy="true">
  <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">send</span></span>
  <span class="f5-btn__label">Sending</span>
</button>
```

## Rules

- At most one `--primary` per view. The primary action goes near the hand:
  the bottom of a form, sheet or modal, the end of a row.
- Labels start with a verb and say what happens ("Save changes", "Delete
  project"), never "OK" or "Submit".
- Icon-only buttons always have an accessible name and a tooltip
  (`data-f5-tooltip`, see [Overlays](overlays.md#tooltips)).
- Keep at least 8px between adjacent buttons.

## Customising

A button reads these properties, so variants are cheap:

| Property | Meaning |
| --- | --- |
| `--h` | height |
| `--p` | circle inset |
| `--body` | pill colour |
| `--fill` | hover colour that sweeps across a carved pill; keep it opaque (the ghost variant fades the whole layer instead) |
| `--circle` | circle colour |
| `--ink` / `--circle-ink` | label / icon colour |
| `--pad-label` | label padding |
