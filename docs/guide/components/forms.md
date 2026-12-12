# Forms

Basic controls are CSS only (`components.css`). The searchable select, date
picker, slider and upload need `menu.js` then `forms.js` (styles in
`forms.css`). Every control writes into a real form input, so forms submit,
reset and the navbar's unsaved-changes guard all just work.

## Field, label, hint and error

```html
<div class="f5-field">
  <label class="f5-label" for="email">Email <span class="f5-label__opt">(optional)</span></label>
  <input class="f5-input" id="email" type="email" autocomplete="email" aria-describedby="email-hint">
  <p class="f5-hint" id="email-hint">We only use it for receipts.</p>
</div>
```

| Class | Role |
| --- | --- |
| `.f5-field` | stacks label, control and messages with an 8px gap |
| `.f5-label` | the visible label (every input has one; placeholders are only format hints) |
| `.f5-label__opt` | "(optional)" in a quieter colour |
| `.f5-hint` | help under the control; may start with an `.f5-icon` |
| `.f5-error` | error message; may start with an `.f5-icon` (`error`) |
| `.f5-field--error` | puts the field in its error state (or set `aria-invalid="true"` on the control) |

Errors appear on blur, next to the field, say how to fix it and never blame:

```html
<div class="f5-field f5-field--error">
  <label class="f5-label" for="f-email">Email</label>
  <input class="f5-input" id="f-email" type="email" value="mia@" aria-invalid="true" aria-describedby="f-email-err">
  <p class="f5-error" id="f-email-err"><span class="f5-icon" aria-hidden="true">error</span>Add the part after the @, like mia@acme.com.</p>
</div>
```

Long forms that fail on submit put an `.f5-alert--danger` with an
`.f5-alert__list` of links to each field at the top (see
[Feedback and states](states.md#alerts-and-banners)).

## Input, textarea, select

| Class | Notes |
| --- | --- |
| `.f5-input` | 48px, surface-2, hover hairline, accent focus ring |
| `.f5-input--pill` | fully round (search fields) |
| `.f5-textarea` | at least 128px tall, resizes vertically |
| `.f5-select` | native `<select>` with a chevron |
| `.f5-input-wrap` | holds a leading `.f5-icon` before an `.f5-input` |
| `.f5-input-wrap--end` | holds a trailing `.f5-spinner` (checking) or `.f5-input-status` (`--success`, `--danger`) |

```html
<div class="f5-input-wrap">
  <span class="f5-icon" aria-hidden="true">search</span>
  <input class="f5-input f5-input--pill" type="search" aria-label="Search" placeholder="Projects, people…">
</div>
```

Help the browser help the user: set `type`, `inputmode` and `autocomplete`
on every input, prefill sensible defaults, ask only for what you need.

## Switch, checkbox, radio

Native inputs, restyled. Wrap with `.f5-choice` for a label you can click.

```html
<label class="f5-choice f5-choice--between">
  <span class="f5-choice__text">Notifications<span class="f5-choice__hint">Push and email</span></span>
  <input class="f5-switch" type="checkbox" role="switch" checked>
</label>
<label class="f5-choice"><input class="f5-check" type="checkbox" checked><span>Remember me</span></label>
<label class="f5-choice"><input class="f5-radio" type="radio" name="ship" checked><span>Standard</span></label>
```

| Class | Role |
| --- | --- |
| `.f5-switch` | on/off switch (`role="switch"`); on = solid accent |
| `.f5-check` | checkbox; checked = solid accent; supports `indeterminate` |
| `.f5-radio` | radio button |
| `.f5-choice` | label row with the control and its text |
| `.f5-choice--between` | text at the start, control at the end |
| `.f5-choice__text` / `__hint` | text and a quieter second line |

## Segmented control

A pill track (p 4) with a pill thumb of `h − 2p`: concentric. The selected
segment is a solid accent fill, like the navbar's current item and the
selected tab. Works with radio inputs and no JavaScript, or with buttons using
`aria-pressed` / `aria-selected`.

```html
<fieldset class="f5-segmented" aria-label="Range">
  <label class="f5-segmented__item"><input type="radio" name="range" checked>Week</label>
  <label class="f5-segmented__item"><input type="radio" name="range">Month</label>
  <label class="f5-segmented__item"><input type="radio" name="range">Year</label>
</fieldset>
```

`--sm` (40px), `--block` (full width, equal segments). Keep it to 2 to 5
options.

## Picker field

`.f5-picker` looks like `.f5-select` but is a button that opens a popup which
melts out of the field, exactly like a [popup menu](menus.md). Leading icon
optional; the chevron turns over while open. A button with an icon circle can
be a trigger too: the popup melts from the circle.

```html
<button type="button" class="f5-picker" aria-haspopup="listbox" aria-controls="tz-pop" aria-labelledby="tz-label tz-value">
  <span class="f5-icon" aria-hidden="true">public</span>
  <span class="f5-picker__value" id="tz-value">Eastern Time</span>
  <span class="f5-icon f5-menu-chevron" aria-hidden="true">expand_more</span>
</button>
```

## Searchable select

```html
<div class="f5-menu f5-combo" id="tz-pop" popover="manual">
  <input name="tz" value="America/New_York" hidden>
  <div class="f5-menu__list">
    <div class="f5-combo__search">
      <span class="f5-icon" aria-hidden="true">search</span>
      <input class="f5-combo__input" type="search" role="combobox" aria-label="Search time zones" placeholder="Search">
    </div>
    <div class="f5-combo__listbox" role="listbox" aria-label="Time zones">
      <div class="f5-option" role="option" data-value="America/New_York" aria-selected="true" data-keywords="new york est">
        <span class="f5-menu__label">Eastern Time</span><span class="f5-menu__hint">UTC−05:00</span>
        <span class="f5-icon f5-menu__check" aria-hidden="true">check</span>
      </div>
      …
    </div>
  </div>
</div>
```

- A search pill on top, a listbox of option pills below (44px, radius 22,
  same as menu items). The selected option is solid accent.
- Search matches the label, the hint and `data-keywords`, ignoring case and
  accents. No match shows `.f5-combo__empty`.
- Group options in `.f5-combo__group` (`role="group"`, heading
  `.f5-menu__heading`).
- Keys: on the field, Enter / Space / ArrowDown open it, typing a letter opens
  it with the letter typed; in the search, ArrowUp/Down move, Enter picks,
  Escape closes.
- Picking writes `data-value` into the hidden input, fires `input` and
  `change` on it, shows `data-short` (or the label) on the trigger and fires
  `f5:select` `{ component: 'select', value, option }`.

Use it for selects with more than about 10 options.

## Date picker

```html
<button type="button" class="f5-picker" aria-haspopup="dialog" aria-controls="due-pop">
  <span class="f5-icon" aria-hidden="true">calendar_month</span>
  <span class="f5-picker__value" data-placeholder="Pick a date"></span>
  <span class="f5-icon f5-menu-chevron" aria-hidden="true">expand_more</span>
</button>
<div class="f5-menu f5-datepicker" id="due-pop" popover="manual" aria-label="Choose a due date"
     data-f5-week-start="1" data-f5-min="2026-01-01" data-f5-max="2027-12-31">
  <input name="due" value="2026-12-18" hidden>
</div>
```

- The calendar is built by `forms.js`: a month grid of 44px day circles that
  become pills of the same radius in a wider field. Today, the selected day
  (solid accent) and out-of-range days are marked.
- The title opens a year grid, then a month grid.
- `data-f5-week-start` (0 = Sunday, 1 = Monday), `data-f5-min`,
  `data-f5-max` (ISO dates).
- Keys: arrows move a day or a week, Home/End the week's start/end,
  PageUp/PageDown a month (with Shift a year), Enter/Space pick, Escape closes;
  Tab stays inside.
- Picking writes the ISO date into the hidden input, fires `input` and
  `change`, and fires `f5:select` `{ component: 'datepicker', value, date }`.

## Slider

A pill track whose accent fill is carved around a full-height thumb showing
the value. The remainder of the track is carved around the thumb too, so the
thumb sits in an empty ring on both sides. A native range input on top keeps
keyboard and assistive technology support.

```html
<span class="f5-label" id="vol-label">Goal alert</span>
<div class="f5-slider" data-f5-suffix="%">
  <input class="f5-slider__input" type="range" min="0" max="100" value="64" aria-labelledby="vol-label">
  <span class="f5-slider__fill" aria-hidden="true"></span>
  <span class="f5-slider__thumb" aria-hidden="true"><span class="f5-slider__value">64%</span></span>
</div>
<div class="f5-slider-scale" aria-hidden="true"><span>0%</span><span>100%</span></div>
```

| Option | Effect |
| --- | --- |
| `data-f5-prefix` / `data-f5-suffix` | format the shown value and the input's `aria-valuetext` |
| `data-f5-ticks` | a mark for every step (up to 20) |
| `.f5-slider--sm` / `--lg` | 40px / 56px tall (default 48) |
| `.f5-slider-scale` | labels under the track, aligned with the thumb's first and last centres |
| `disabled` on the input | muted, still opaque |

Without `forms.js`, set `--v` (0 to 1) on `.f5-slider` yourself.

## File upload

```html
<div class="f5-upload" data-f5-max-size="10MB">
  <label class="f5-upload__zone">
    <input class="f5-upload__input" type="file" name="files" multiple accept=".pdf,image/*">
    <span class="f5-upload__icon" aria-hidden="true"><span class="f5-icon">upload</span></span>
    <span class="f5-upload__title">Drop files here</span>
    <span class="f5-upload__hint">PDF or images, up to 10 MB each</span>
    <span class="f5-btn" aria-hidden="true">
      <span class="f5-btn__icon"><span class="f5-icon">add</span></span><span class="f5-btn__label">Choose files</span>
    </span>
  </label>
  <ul class="f5-upload__files" aria-label="Files"></ul>
</div>
```

- A dashed drop zone (a `<label>` around the file input, so clicking anywhere
  opens the file dialog). `.f5-upload--compact` is a one-row zone.
- Each file becomes a carved 56px `.f5-file` row: a thumbnail or file-type
  icon circle, name, size, an opaque accent progress tint and a remove button.
- Files that don't match `accept` or `data-f5-max-size` get an error row that
  says how to fix it.
- The file input always holds the kept files.
- Fires `f5:upload-add` `{ items }` on `.f5-upload`; each item is
  `{ file, el, progress(pct), done(), error(msg) }`, so you drive the rows
  while you upload. Removing fires `f5:upload-remove` `{ file }`.
  `data-f5-simulate` fakes progress (demos only).

```js
F5.on('#photos', 'upload-add', e => {
  for (const item of e.detail.items) upload(item.file, pct => item.progress(pct)).then(item.done, err => item.error(err.message));
});
```
