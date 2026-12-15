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

A carved button (icon circle + pill) **melts** on hover:

1. The empty ring closes. The pill's tips run round the circle and its notch
   shrinks onto it, while circle and pill both take the hover colour
   (`--fill`), so they become one plain pill.
2. The label and the icon end up as one group, 8px apart, centred in the
   pill, with the icon on the other side of the label. The icon fades out
   quickly as it sets off (drifting the way it is going), so it never
   crosses the text, and fades back in once it has landed.

With `--icon-end` it all runs mirrored, and in right-to-left text the sides
swap. The width never changes: the hover layout is the rest layout
mirrored. Moving the pointer away runs it backwards from wherever it is.

- One registered number, `--f5-melt` (0 to 1, `@property`), drives it, with
  a transition of `--f5-dur-melt` (400ms) on the curve `--f5-ease-melt`
  (`cubic-bezier(.45, 0, .05, 1)`: a soft start, a sharp peak in speed,
  then a long smooth slow-down). Leaving mid-way goes back from where it
  got to, and hovering again while it returns turns it round there.
- Only devices that hover get it (`@media (hover: hover)`): a tap on a phone
  doesn't leave a button half melted.
- Reduced motion: the colours merge at once and nothing travels.
- Menu triggers (`aria-haspopup`) keep a plain hover (the pill takes
  `--fill`, the glyph scales up 1.14x): their menu melts out of the circle,
  so the circle stays put.
- Icon-only and label-only buttons: the circle brightens, the glyph scales
  up in place; a label-only pill lifts its colour a touch.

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
| `--fill` | hover colour of a carved pill (the melted pill); keep it opaque (the ghost variant fades the whole layer instead) |
| `--f5-dur-melt` | length of the hover melt (default 400ms) |
| `--f5-ease-melt` | curve of the hover melt and toast entrance (default `cubic-bezier(.45, 0, .05, 1)`) |
| `--circle` | circle colour |
| `--ink` / `--circle-ink` | label / icon colour |
| `--pad-label` | label padding |
