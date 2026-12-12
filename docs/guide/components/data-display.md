# Data display

Small building blocks for showing information: chips, badges, stats, list
rows, avatars, progress, steps, tabs, dividers and key hints. All CSS only
(`components.css`); tabs get keyboard support from `framework5.js`.

## Chip

A small pill for tags, filters and links.

```html
<a class="f5-chip" href="#">Widget</a>
<span class="f5-chip f5-chip--accent">Revenue
  <button class="f5-chip__remove" aria-label="Remove Revenue"><span class="f5-icon" aria-hidden="true">close</span></button>
</span>
```

`--accent` is an opaque accent tint with accent text. `__remove` is a small
round remove button. A chip that is a link or button looks interactive; a
static one must not.

## Badge

A compact count or status label.

```html
<span class="f5-badge">New</span>
<span class="f5-badge f5-badge--accent">3</span>
<span class="f5-badge f5-badge--success">Paid</span>
<span class="f5-badge f5-badge--danger">Overdue</span>
<span class="f5-badge f5-badge--outline">Archived</span>
<span class="f5-badge f5-badge--dot" aria-label="Unread"></span>
```

Coloured badges mix their colour into a surface; they are never see-through.

## Stat

A big number with a label and a change.

```html
<div class="f5-stat">
  <span class="f5-stat__label">Net revenue</span>
  <span class="f5-stat__value">$48,210</span>
  <span class="f5-stat__delta f5-stat__delta--up">
    <span class="f5-icon" aria-hidden="true">arrow_upward</span><span>12.4%</span><span>vs last month</span>
  </span>
</div>
```

`--sm` / `--lg` sizes, `__delta--up` (success) and `__delta--down` (danger).
Values use tabular figures. Chunk long numbers with thousands separators.

## List rows

Rows with a lead icon circle, a title and meta line, and something at the end.

```html
<ul class="f5-list f5-list--inset">
  <li>
    <a class="f5-list__item" href="#">
      <span class="f5-list__lead"><span class="f5-icon" aria-hidden="true">payments</span></span>
      <span class="f5-list__body">
        <span class="f5-list__title">Payment received</span>
        <span class="f5-list__meta">Northwind · 2 min ago</span>
      </span>
      <span class="f5-list__trail">+$1,280</span>
    </a>
  </li>
</ul>
```

| Class | Role |
| --- | --- |
| `.f5-list__item` | the row (a link, button or plain element) |
| `.f5-list__lead` | the icon circle; `--accent` for the one row that needs attention |
| `.f5-list__body`, `__title`, `__meta` | text |
| `.f5-list__trail` | value, badge or chevron at the end |
| `.f5-list--inset` | dividers start after the lead, like platform lists |
| `.f5-list--bleed` | inside a widget body, rows reach to the inset's edges |

## Avatar

```html
<span class="f5-avatar">AL</span>
<span class="f5-avatar f5-avatar--lg"><img src="mia.jpg" alt="Mia Chen"></span>
<span class="f5-avatar-wrap"><span class="f5-avatar">MR</span><span class="f5-badge f5-badge--dot" aria-label="Online"></span></span>
<span class="f5-avatar-group" role="img" aria-label="5 collaborators">
  <span class="f5-avatar">AL</span><span class="f5-avatar">GH</span><span class="f5-avatar">+3</span>
</span>
```

Sizes `--sm` (32), default 40, `--lg` (56), `--xl` (80), or `--size`.
`--accent` fills it with the accent. In a group, avatars overlap with a ring
in `--f5-ring` (set it to the colour behind the group).

## Progress

A track pill with a fill pill inset by `p`, so they are concentric.

```html
<div class="f5-progress-meta"><span>Design</span><strong>64%</strong></div>
<div class="f5-progress" role="progressbar" aria-label="Design progress"
     aria-valuenow="64" aria-valuemin="0" aria-valuemax="100" style="--value: 64%">
  <div class="f5-progress__fill"></div>
</div>
```

| Class | Effect |
| --- | --- |
| `--accent` / `--success` | fill colour (default: text colour) |
| `--sm` / `--lg` | 8px / 24px tall (default 14) |
| `--indeterminate` | a moving fill when the length is unknown |
| `.f5-progress-meta` | label and value above the bar |

## Steps

Progress through a flow of a few steps. Flows of three or more steps show
progress.

```html
<ol class="f5-steps" aria-label="Setup progress, step 2 of 4">
  <li class="is-done"></li><li aria-current="step"></li><li></li><li></li>
</ol>
```

Done steps are white, the current step is the accent.

## Tabs

A long pill in the same language as the navbar and segmented control: pill
track, pill items, the selected tab is a solid accent fill. Track radius =
item/2 + p, so items are concentric with it.

```html
<div class="f5-tabs" role="tablist" aria-label="Project">
  <button class="f5-tab" role="tab" id="tab-1" aria-controls="panel-1" aria-selected="true">Overview</button>
  <button class="f5-tab" role="tab" id="tab-2" aria-controls="panel-2" aria-selected="false" tabindex="-1">Activity <span class="f5-badge">8</span></button>
</div>
<div class="f5-tabpanel" role="tabpanel" id="panel-1" aria-labelledby="tab-1">…</div>
<div class="f5-tabpanel" role="tabpanel" id="panel-2" aria-labelledby="tab-2" hidden>…</div>
```

With `framework5.js`, clicking a tab switches panels (`aria-selected`,
`hidden`, roving `tabindex`), and Arrow keys, Home and End move between tabs.
`.f5-tabs--block` makes the tabs fill the width. Keep to 2 to 5 tabs.

## Divider

```html
<hr class="f5-divider">
<span class="f5-divider f5-divider--vertical"></span>
```

## Key hint

```html
<kbd class="f5-kbd">⌘</kbd><kbd class="f5-kbd">K</kbd>
```

Used inside tooltips and menu hints.
