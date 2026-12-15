# Navbar and action bar

Framework5 is headless: nothing is pinned to the top. The floating glass
navbar at the bottom is the only navigation, and it doubles as the place
where page-level prompts appear (unsaved changes, bulk actions).

## Floating navbar

A glass pill, detached from the edges, icons only. Hovering or focusing an
item grows the bar upward (its bottom edge never moves) and shows that item's
name centred in the new top strip. The current page is a solid accent circle.

CSS only; `framework5.js` adds the prompts below.

```html
<nav class="f5-navbar" aria-label="Primary">
  <a class="f5-navbar__item" href="/" aria-current="page">
    <span class="f5-navbar__label">Home</span>
    <span class="f5-icon" aria-hidden="true">home</span>
  </a>
  <a class="f5-navbar__item" href="/reports">
    <span class="f5-navbar__label">Reports</span>
    <span class="f5-icon" aria-hidden="true">bar_chart</span>
  </a>
  <span class="f5-navbar__sep"></span>
  <a class="f5-navbar__item" href="/account">
    <span class="f5-navbar__label">Account</span>
    <span class="f5-icon" aria-hidden="true">person</span>
  </a>
</nav>
```

| Class / state | Effect |
| --- | --- |
| `.f5-navbar` | fixed, centred, `--f5-navbar-gap` (20px) above the bottom and the safe area |
| `.f5-navbar__item` | 52px item (48px at xs) |
| `.f5-navbar__label` | the item's name: shown in the top strip on hover/focus, and always its accessible name (hidden with opacity only) |
| `aria-current="page"` | solid accent circle, `--f5-on-accent` icon |
| `.f5-navbar__sep` | a thin divider between groups |
| `.is-open` | keep the bar grown with the current page's label shown (touch) |
| `.f5-navbar--static` | in the page flow instead of fixed (docs and demos) |

Geometry: bar radius = item/2 + p, so the item highlight is concentric, and
the bar keeps that radius when it grows into a rounded rectangle.

Tunable with `--item` (52px), `--p` (6px), `--strip` (30px label strip).

### Rules

- 3 to 5 items, 7 at most (Hick, Miller). Home first, the most used at the
  ends.
- Standard, recognisable icons; the label appears on hover **and** keyboard
  focus; the bar never hides on scroll.
- Search, account and notifications are navbar items, not a header.
- Give `<body>` the `.f5-page` class so content is never covered.

## The save prompt (unsaved changes)

While a form has unsaved changes you can't leave without saving or
discarding, so the navbar itself morphs into the prompt: the same glass shell
widens or narrows to fit an icon circle, "N unsaved changes", Discard and Save.
Saving or discarding morphs it back.

```html
<form id="settings-form">…</form>

<nav class="f5-navbar" aria-label="Primary" data-f5-guard="settings-form">
  <div class="f5-navbar__prompt" role="group" aria-label="Unsaved changes">
    <span class="f5-navbar__prompt-icon" aria-hidden="true"><span class="f5-icon">edit_note</span></span>
    <p class="f5-navbar__prompt-text"><strong><span data-f5-unsaved-count>1</span> unsaved</strong><span class="f5-long"> change<span data-f5-plural>s</span></span></p>
    <button type="reset" form="settings-form" class="f5-btn f5-btn--ghost">Discard</button>
    <button type="submit" form="settings-form" class="f5-btn f5-btn--primary">
      <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">check</span></span>
      <span class="f5-btn__label">Save</span>
    </button>
  </div>
  <a class="f5-navbar__item" href="/" aria-current="page">…</a>
  …
</nav>
```

With `framework5.js`:

- `data-f5-guard="formId"` watches the form. While it differs from its saved
  values, the navbar gets `.is-dirty` and shows its `.f5-navbar__prompt`.
- `[data-f5-unsaved-count]` shows how many fields changed; elements in the navbar with `data-f5-plural` (an "s") hide when the count is 1.
- Reset (Discard) or submit (Save) morphs it back. Submitting treats the
  current values as saved; if you save with `fetch`, call
  `event.preventDefault()` in your submit handler and the guard still resets.
- The width animates and the contents cross-fade (instant under reduced
  motion); the hidden layer is made `inert`; leaving the tab with unsaved
  changes asks first.
- Pickers from `forms.js` fire `input`/`change` on their hidden inputs, so
  they count as changes too.

Without JavaScript, toggle `.is-dirty` on the navbar yourself.

## The bulk prompt (selected rows)

While table rows are selected, the navbar morphs into
`.f5-navbar__prompt--bulk`: the same shell and carve as the save prompt, with
the count in a solid accent circle. Unsaved changes win if both apply. Markup
and events are on [Tables](tables.md#bulk-actions).

## Driving the navbar from code

```js
F5Navbar.setState(nav, 'is-dirty', true);   // or 'is-bulk'
```

It animates the morph and fires `f5:navbar-state` on the navbar with
`{ state, on }`.

## Action bar

For other actions that must stay in reach while scrolling, use the action bar:
a glass pill docked above the navbar (sticky, `--f5-z-header`).

Put it as the **last child of `.f5-container`**, after the page content. It is
`position: sticky`, so it sticks within its parent: as a direct child of
`<body>` it would run edge to edge and touch the content above it.

```html
<div class="f5-actionbar">
  <p class="f5-actionbar__title">Quarterly report</p>
  <div class="f5-actionbar__actions">
    <button class="f5-btn f5-btn--ghost">Preview</button>
    <button class="f5-btn f5-btn--primary">
      <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">send</span></span>
      <span class="f5-btn__label">Publish</span>
    </button>
  </div>
</div>
```

| Class | Role |
| --- | --- |
| `.f5-actionbar` | 48px items, 6px inset, radius h/2 + p (concentric with 48px buttons) |
| `.f5-actionbar__lead` | optional avatar or icon at the start |
| `.f5-actionbar__title` | one line; on phones the actions move to a second row rather than squeeze it |
| `.f5-actionbar__actions` | buttons or a segmented control at the end |

For unsaved changes, prefer the navbar's save prompt over an action bar.
