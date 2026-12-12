# Widget

The widget is Framework5's container: a big rounded shell (`--f5-surface-1`)
with a darker inset (`--f5-surface-inset`) inside it. The shell's top gap
holds the title. Related content shares one widget; unrelated content gets its
own (Law of Common Region). One idea per widget.

CSS only (`components.css`).

```html
<section class="f5-widget">
  <header class="f5-widget__head">
    <h3 class="f5-widget__title">Revenue <span class="f5-widget__subtitle">Last 30 days</span></h3>
    <div class="f5-widget__actions">
      <button class="f5-btn f5-btn--sm">…</button>
    </div>
  </header>
  <div class="f5-widget__body">…</div>
</section>
```

## Geometry

- Shell radius 32 (`--f5-widget-r`), gap 8 (`--f5-widget-p`), so the inset's
  radius is 24: concentric.
- The inset's padding is 24 (`--f5-widget-body-p`).
- The title has 16px above it and 14px below it, and its left edge lines up
  with the inset's content (shell gap + body padding).
- The hairline is an inset box-shadow, not a border, so it never shifts the
  `r − p` arithmetic by a pixel.

## Parts

| Class | Role |
| --- | --- |
| `.f5-widget` | the shell |
| `.f5-widget__head` | optional head in the shell's top gap; without it the inset starts at the top |
| `.f5-widget__title` | the title (22px bold); an `.f5-icon` inside it is muted |
| `.f5-widget__subtitle` | small line under the title |
| `.f5-widget__actions` | buttons at the end of the head (small buttons fit the 48px head) |
| `.f5-widget__body` | the darker inset |
| `.f5-widget__body--tight` | tighter padding for an inset that holds nested shapes (applied automatically to a body whose children are widgets) |
| `.f5-widget__start` / `__end` | a band in the shell to the left / right of the inset |
| `.f5-widget__foot` | a band in the shell below the inset, mirroring the head |

## Variants

| Class | Look |
| --- | --- |
| `.f5-widget--flush` | no inset: content sits directly on the shell |
| `.f5-widget--accent` | accent shell (counts as the view's one accent) |
| `.f5-widget--glass` | glass shell, for widgets floating over imagery |

## Bands

Besides the title space on top, the shell can reserve space on the left,
right and bottom for text, images or controls.

```html
<section class="f5-widget">
  <div class="f5-widget__start f5-band--media f5-band--md"><img src="cover.jpg" alt=""></div>
  <div class="f5-widget__body">…</div>
  <footer class="f5-widget__foot"><span>Source: Stripe</span><span>2 min ago</span></footer>
</section>
```

| Class / token | Effect |
| --- | --- |
| `.f5-band--sm` / `--md` / `--lg` | preset width (start/end: 144 / 200 / 280) or height (foot: 56 / 96 / 160) |
| `--f5-band` | any width (start/end) or min-height (foot); unset = fits its content |
| `.f5-band--media` | fills the band with the image, svg, video or `.f5-media` inside; radius `r − p` (concentric with the shell), one shell gap from the inset |
| `--f5-widget-band-gap` | text bands breathe like the title (16px plus the shell gap) |

At md (640px) and below, side bands stack above and below the inset; media
bands are `--f5-widget-media-h` (160px) tall.

## Nesting

Widgets nest, and corners stay concentric: a widget inside a body reads the
body's `--f5-child-r` as its own radius and uses `--f5-widget-p-nested` (6px).
Anything else inside a body that should be concentric gets `.f5-nest` (see
[Design language](../design-language.md#concentric-corners)).

## Rules

- Inner gaps are at most half the gaps between widgets (24 to 32px between
  widgets).
- Text in the inset stays at least 24px from its edge.
- No decorative gradients, textures or illustrations inside working widgets.
