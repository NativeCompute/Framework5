# Charts

Line and area charts, columns, donuts, concentric rings, sparklines, bar
lists, meters and legends. `charts.js` draws charts as SVG at the element's
real pixel size (crisp 1px grid lines, exact 2px strokes, round circles at any
zoom) and redraws on resize. Styles in `charts.css`. Sparklines, bar lists and
meters work without the script; drawn charts show their data table instead.

## The rules charts follow

- **One accent.** One series, bar or segment is in the page accent; the rest
  use a neutral grey ramp (`--f5-chart-n1`, `-n2`, `-n3`). Status colours only
  when the data is a status.
- **Opaque colour.** Every coloured mark is solid; area fills and halos mix the
  colour into the surface underneath (`--f5-chart-bg`), never fade to
  transparent.
- **Continuity.** Columns are the progress track standing up (track pill, fill
  pill inset by p, concentric). Rings are the same track bent into a circle. A
  donut is round-capped pills with empty gaps. The tooltip is the framework
  tooltip. Legend keys have the same shape as the marks they name.
- **Space to breathe.** Axis text is Questrial 12px in `--f5-text-3`, 12px
  clear of the plot; legends sit 16px above it.

## Drawing a chart

```html
<figure class="f5-chart" aria-label="Subscriptions grew every month in 2026, from 18k to 41k."
  data-f5-chart='{
    "type": "line",
    "labels": ["Jan", "Feb", "Mar", "Apr"],
    "series": [
      { "name": "Subscriptions", "values": [18, 21, 26, 31], "area": true },
      { "name": "2025", "values": [12, 14, 15, 19], "dash": true }
    ],
    "format": { "prefix": "$", "suffix": "k", "decimals": 1 }
  }'></figure>
```

Always give the figure an `aria-label` that says what the chart shows in one
sentence.

### Options

| Key | Types | Meaning |
| --- | --- | --- |
| `type` | all | `line`, `bar`, `donut` or `rings` |
| `labels` | line, bar | the x categories |
| `series` | all | line/bar: `{ name, values, area?, dash?, highlight?, tone? }`; donut: `{ name, value, highlight? }`; rings: `{ name, value, max }` |
| `format` | all | `{ prefix, suffix, decimals }` for values in axes, tooltips and the table |
| `highlight` | bar | the index of the one category drawn in the accent |
| `min`, `max` | line, bar | axis bounds (otherwise nice ticks are chosen) |
| `tracks` | bar | `true` (default): progress-track columns; `false`: plain bars on a grid (grouped series) |
| `center` | donut, rings | `{ value, label }` in the middle |
| `legend` | all | `true` / `false` |
| `total` | stacked bar | `false` hides the total row in the tooltip |

Colour: the series with `"highlight": true` (or the first) takes the accent.
Force a colour with `"tone": "accent" | "1" | "2" | "3" | "success" | "danger" | "warning"`.

Bars: one series = track columns; several series with tracks = stacked
columns (gaps of p between parts, round ends); `"tracks": false` = grouped
bars on a grid.

```json
{"type":"bar","labels":["Jan","Feb","Mar"],"highlight":2,"series":[{"name":"Orders","values":[120,140,190]}]}
{"type":"donut","center":{"value":"62%","label":"of plan"},"series":[{"name":"Business","value":31.4,"highlight":true},{"name":"Team","value":9.8}]}
{"type":"rings","series":[{"name":"New MRR","value":85,"max":100},{"name":"Customers","value":71,"max":100}]}
```

### Layout classes

| Class | Effect |
| --- | --- |
| `--sm` / `--lg` | plot height 160 / 320 (default 240, or set `--f5-chart-h`) |
| `--fill` | grow to fill a flex parent |
| `--side` | legend beside the plot (automatic for donuts and rings unless `--stack`) |
| `--stack` | legend under the plot |
| `--on-shell` | for charts sitting on a widget shell rather than its inset (automatic in `.f5-widget--flush`) |

### Keyboard and screen readers

The chart is focusable. Left/Right/Home/End move between points and show the
tooltip, Escape hides it, and each move is announced politely (through
`F5.announce` when `events.js` is loaded). The values are also in a visually
hidden table.

### API

```js
F5Charts.mount(el)          // draw a chart added after load
F5Charts.update(el, data)   // redraw with new data
F5Charts.refresh()          // redraw every chart
```

## Sparklines

```html
<svg class="f5-spark f5-spark--accent" data-f5-spark="3,5,4,8,7,9"></svg>
<svg class="f5-spark f5-spark--inline f5-spark--up" data-f5-spark="3,4,6,9"></svg>   <!-- 96 × 24, for tables -->
```

Tones `--accent`, `--up` (success), `--down` (danger); default neutral.

## Bar list

```html
<ul class="f5-barlist">
  <li class="f5-barlist__item f5-tone-accent" style="--value: 62%">
    <span class="f5-barlist__label">Direct</span><span class="f5-barlist__value">7,730</span>
    <span class="f5-barlist__track"><span class="f5-barlist__fill"></span></span>
  </li>
</ul>
```

`.f5-barlist--sm` for a compact list.

## Meter

```html
<span class="f5-meter" style="--value: 74%">
  <span class="f5-meter__track"><span class="f5-meter__fill"></span></span>74%
</span>
```

## Legend

```html
<ul class="f5-legend">
  <li class="f5-legend__item f5-tone-accent"><i class="f5-legend__key f5-legend__key--line"></i>Subscriptions</li>
  <li class="f5-legend__item f5-tone-2"><i class="f5-legend__key f5-legend__key--dash"></i>2025</li>
</ul>
```

Keys: default (square-ish pill), `--line`, `--dash`, `--none`. `--rows` lays
items out as rows with `__name`, `__value` and `__share`; `--end` aligns to
the end.

## Tones

`.f5-tone-accent`, `.f5-tone-1`, `.f5-tone-2`, `.f5-tone-3`,
`.f5-tone-success`, `.f5-tone-danger`, `.f5-tone-warning` set the colour of
bar-list items, meters, legend keys and drawn marks.

## Tokens

| Token | Default |
| --- | --- |
| `--f5-chart-n1` / `-n2` / `-n3` | `#b4b4bc` / `#7c7c86` / `#55555d` |
| `--f5-chart-grid` / `--f5-chart-base` | grid lines / baseline |
| `--f5-chart-track` / `-track-hover` | column and ring tracks |
| `--f5-chart-bg` | what fills mix into (the inset) |
| `--f5-chart-h` | plot height (240) |
| `--f5-chart-axis-gap` | 12px between axis text and plot |
