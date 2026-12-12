# Tables

`.f5-table` is a plain, styled table (CSS only, `components.css`). With
`table.js` (styles in `table.css`) headers become sort pills and rows become
selectable, with bulk actions in the navbar.

## Basic table

```html
<div class="f5-table-wrap">
  <table class="f5-table f5-table--hover">
    <thead><tr><th scope="col">Client</th><th scope="col" class="f5-table__num">Amount</th></tr></thead>
    <tbody>
      <tr><td>Northwind</td><td class="f5-table__num">$1,280.00</td></tr>
    </tbody>
  </table>
</div>
```

| Class | Effect |
| --- | --- |
| `.f5-table` | hairline rows |
| `.f5-table-wrap` | horizontal scroll on small screens (instead of breaking the page) |
| `.f5-table__num` | tabular numbers aligned to the end |
| `.f5-table__muted` | secondary text |
| `--hover` | rows highlight on hover |
| `--compact` | tighter cells |

Empty values show a dash; long text truncates or wraps without breaking the
layout. Sparklines (`.f5-spark--inline`) and meters (`.f5-meter`) from
[Charts](charts.md) fit in cells.

## Sorting

```html
<th scope="col" data-f5-sort>Client</th>                          <!-- text, natural order: INV-9 < INV-10 -->
<th scope="col" data-f5-sort="number">Amount</th>                 <!-- "$1,280.00", "12 %", "—" -->
<th scope="col" data-f5-sort="date" aria-sort="descending">Issued</th>   <!-- sorted on load -->
<td data-sort="2026-11-02">Nov 2</td>                              <!-- overrides the cell text -->
```

- `table.js` wraps each label in a 32px sort pill (`.f5-table__sort`, radius
  16, with a 24px icon circle at p 4). The sorted column's arrow sits in a
  solid accent circle; the others show a quiet unfold icon so every header
  reads as clickable.
- The first click sorts ascending (`data-f5-sort-first="descending"` flips
  that), the next reverses. Blank values always sort last.
- Rows glide to their new place (FLIP, 280ms; none under reduced motion).
- Fires `f5:sort` `{ column, direction }` on the table.

## Selecting

```html
<table class="f5-table f5-table--select" id="invoices">
  <thead><tr>
    <th scope="col" class="f5-table__select"><input type="checkbox" class="f5-check" aria-label="Select all invoices"></th>
    <th scope="col" data-f5-sort>Client</th>
    …
  </tr></thead>
  <tbody>
    <tr>
      <td class="f5-table__select"><input type="checkbox" class="f5-check" aria-label="Select INV-2041, Northwind"></td>
      <td>Northwind</td>
      …
    </tr>
  </tbody>
</table>
```

- Click a row (outside links and buttons) or its checkbox to toggle it;
  Shift+click selects a range; Escape clears. The header checkbox selects all
  or none and goes indeterminate for some.
- Selected rows get an opaque accent tint. Touching selected rows melt into one
  block with round ends (radius 22 = checkbox radius 8 + 14px inset).
- Inside a widget (above md), the checkboxes sit in a 40px band of the outer
  shell, to the left of the inset; row tints stay inside the inset.
- Fires `f5:selectionchange` `{ rows, count }`.

## Bulk actions

While rows are selected, the navbar morphs into its bulk prompt (same shell
and carve as the save prompt), with the count in a solid accent circle. Put
the prompt inside the page's navbar:

```html
<nav class="f5-navbar" aria-label="Primary">
  <div class="f5-navbar__prompt f5-navbar__prompt--bulk" role="group" aria-label="Selected invoices" data-f5-bulk-for="invoices">
    <span class="f5-navbar__prompt-icon f5-navbar__prompt-icon--count" aria-hidden="true" data-f5-selected-count>0</span>
    <p class="f5-navbar__prompt-text" aria-live="polite">
      <span class="f5-navbar__prompt-num"><strong data-f5-selected-count>0</strong> </span>selected
    </p>
    <button class="f5-btn" data-f5-bulk-action="archive">…Archive</button>
    <button class="f5-btn f5-btn--danger" data-f5-bulk-action="delete">…Delete</button>
    <button class="f5-btn f5-btn--icon f5-btn--ghost" data-f5-bulk-clear aria-label="Clear selection">…</button>
  </div>
  <a class="f5-navbar__item" …>…</a>
</nav>
```

- `data-f5-bulk-for` names the table's id.
- `[data-f5-selected-count]` shows the count.
- `[data-f5-bulk-action="…"]` buttons fire `f5:bulkaction` `{ action, rows }`
  on the table.
- `[data-f5-bulk-clear]` clears the selection.
- Unsaved changes win: if the page also has a dirty form, the save prompt
  shows.

```js
F5.on('#invoices', 'bulkaction', e => {
  if (e.detail.action === 'archive') archive(e.detail.rows);
  F5Table.clear(e.currentTarget);
});
```

## API

```js
F5Table.selected(table)          // → selected <tr> elements
F5Table.clear(table)             // clear the selection
F5Table.sort(th, 'ascending')    // sort by a column
F5Table.refresh(table)           // after adding rows yourself (removals are noticed anyway)
```
