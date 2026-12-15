# Overlays

Dialogs, alert dialogs, drawers, popovers, tooltips and accordions. Every
panel belongs to the menu family: a solid `--f5-surface-2` rim, a darker
`--f5-surface-1` inset body and concentric corners.

Styles in `overlays.css` (modal basics in `components.css`). Behaviour needs
`framework5.js`, `menu.js` and `overlays.js`.

## Dialog

```html
<button class="f5-btn" data-f5-open="dlg-invite">Invite people</button>

<dialog class="f5-modal" id="dlg-invite" aria-labelledby="di-title" aria-describedby="di-desc">
  <form method="dialog" style="display:contents">
    <div class="f5-modal__head">
      <div>
        <h3 class="f5-modal__title" id="di-title">Invite people</h3>
        <p class="f5-modal__desc" id="di-desc">They get an email with a link that works for 7 days.</p>
      </div>
      <button type="button" class="f5-btn f5-btn--ghost f5-btn--icon" data-f5-close aria-label="Close">
        <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">close</span></span>
      </button>
    </div>
    <div class="f5-modal__body">…</div>
    <div class="f5-modal__foot">
      <button type="button" class="f5-btn" data-f5-close>Cancel</button>
      <button class="f5-btn f5-btn--primary" value="send">Send invites</button>
    </div>
  </form>
</dialog>
```

| Class | Role |
| --- | --- |
| `.f5-modal` | the panel: radius 32, inset body 24 |
| `.f5-modal__head` / `__title` / `__desc` | title row with the close button top-right |
| `.f5-modal__body` | the darker inset (`--plain` for none) |
| `.f5-modal__foot` | actions; the primary goes last |
| `.f5-modal--sheet` | a bottom sheet with a grabber |

- Open with `data-f5-open="id"` or `F5Overlay.open(dialog)`.
- Close with `data-f5-close`, Escape, a click on the backdrop, a
  `<form method="dialog">` button (its `value` becomes `returnValue`) or
  `F5Overlay.close(dialog, returnValue)`. Every close plays the exit animation.
- `showModal()` traps focus and gives it back to the opener.
- At md (640px) and below, modals become bottom sheets.

## Alert dialog

For destructive or important questions. An 88px emblem bump melts into the top
of the panel with concave fillets.

```html
<dialog class="f5-modal f5-modal--alert f5-modal--danger" id="dlg-delete" role="alertdialog"
        aria-labelledby="dd-t" aria-describedby="dd-d">
  <div class="f5-modal__emblem" aria-hidden="true"><span class="f5-icon">delete</span></div>
  <div class="f5-modal__head">
    <h3 class="f5-modal__title" id="dd-t">Delete Kestrel?</h3>
    <p class="f5-modal__desc" id="dd-d">Its 3 dashboards and every share link go for good. This can't be undone.</p>
  </div>
  <div class="f5-modal__body">
    <div class="f5-confirm">
      <label class="f5-label" for="dd-in">Type <span class="f5-confirm__phrase">Kestrel</span> to confirm</label>
      <input class="f5-input" id="dd-in" data-f5-confirm="Kestrel" autocomplete="off" spellcheck="false">
    </div>
  </div>
  <div class="f5-modal__foot">
    <button class="f5-btn" data-f5-close autofocus>Keep project</button>
    <button class="f5-btn f5-btn--danger" data-f5-requires="dd-in" data-f5-close value="delete" disabled>Delete Kestrel</button>
  </div>
</dialog>
```

- Tones: `--danger`, `--warning`, `--success` (default: accent).
- No backdrop dismiss: a destructive question needs an answer.
- Type-to-confirm: `data-f5-confirm="phrase"` on an input enables the button
  that names it with `data-f5-requires="inputId"` once the phrase is typed
  (case and outer spaces ignored).
- Focus the safe choice (`autofocus`), name the thing in the destructive
  button ("Delete Kestrel", not "Delete").

## Drawer

A floating side sheet 12px off the viewport edges; a bottom sheet with
drag-to-dismiss at md and below.

```html
<dialog class="f5-drawer" id="drw-filter" aria-labelledby="df-t">
  <span class="f5-drawer__grab" aria-hidden="true"></span>
  <header class="f5-drawer__head">
    <div><h2 class="f5-drawer__title" id="df-t">Filters</h2><p class="f5-drawer__desc">218 of 1,240 reports match.</p></div>
    <button class="f5-btn f5-btn--ghost f5-btn--icon" data-f5-close aria-label="Close">…</button>
  </header>
  <div class="f5-drawer__body">
    <p class="f5-drawer__section">Status</p>
    …
  </div>
  <footer class="f5-drawer__foot">…</footer>
</dialog>
```

| Class | Role |
| --- | --- |
| `.f5-drawer--start` | from the left instead of the right |
| `.f5-drawer--wide` | wider panel |
| `__grab` | the grabber shown as a bottom sheet |
| `__head`, `__title`, `__desc` | head |
| `__body` (`--flush`) | inset body |
| `__section` | small section heading |
| `__spacer` | pushes what follows to the end |
| `__foot` | actions |

As a bottom sheet, drag the grabber or head down to dismiss (past 96px or a
quick flick); anything less springs back.

## Popover

A `.f5-menu` holding content instead of items. It melts out of its trigger
exactly like a menu.

```html
<button class="f5-btn" aria-haspopup="dialog" aria-controls="pop-share">Share</button>
<div class="f5-menu f5-popover" id="pop-share" popover="manual" role="dialog" aria-labelledby="ps-t">
  <div class="f5-menu__list">
    <div class="f5-popover__body">
      <h3 class="f5-popover__title" id="ps-t">Share Q4 report</h3>
      <p class="f5-popover__text">Anyone in Kestrel Labs with the link can view.</p>
      <div class="f5-popover__row"><input class="f5-input" aria-label="Link" value="kestrel.app/r/q4" readonly></div>
    </div>
    <div class="f5-popover__actions">
      <button class="f5-btn" data-f5-close>Done</button>
      <button class="f5-btn f5-btn--primary">Copy link</button>
    </div>
  </div>
</div>
```

`.f5-popover--wide`, `__choices` / `__choice` for option lists,
`__actions--block` for full-width actions. Focus moves to the first field or
button; Tab past either end closes and returns to the trigger; arrow keys stay
with the content; `[data-f5-close]` inside closes.

## Tooltips

```html
<button class="f5-btn f5-btn--icon" aria-label="Copy link" data-f5-tooltip="Copy link" data-f5-shortcut="⌘C">
  <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">link</span></span>
</button>
```

With `overlays.js`, `data-f5-tooltip` shows a 32px light pill with a melted
nub in the top layer, on hover and keyboard focus. On touch screens a long
press (about half a second) shows it, and the tap that ends the long press
doesn't also activate the control. It flips and clamps to stay on screen.
`data-f5-shortcut` adds a key hint.

Without JavaScript, use the CSS-only tooltip, which has the same look:

```html
<span class="f5-tooltip-host">
  <button class="f5-btn f5-btn--icon" aria-label="Copy link" aria-describedby="tip-1">…</button>
  <span class="f5-tooltip" role="tooltip" id="tip-1">Copy link <kbd>⌘C</kbd></span>
</span>
```

`.f5-tooltip--below` places it under the host. Every icon-only control needs
both an accessible name and a tooltip.

## Accordion

`<details>` rows. Each row's icon circle sits in the item's corner with the
item carved around it like a button; the open item's circle is solid accent.

```html
<div class="f5-accordion">
  <details class="f5-accordion__item" name="faq" open>
    <summary class="f5-accordion__head">
      <span class="f5-accordion__icon"><span class="f5-icon" aria-hidden="true">bolt</span></span>
      <span class="f5-accordion__title">How fast are the dashboards?<span class="f5-accordion__meta">Performance</span></span>
      <span class="f5-accordion__chevron" aria-hidden="true"><span class="f5-icon">expand_more</span></span>
    </summary>
    <div class="f5-accordion__body"><p>…</p></div>
  </details>
</div>
```

Shell radius 36, item radius 28. `.f5-accordion--flush` drops the shell.
Items sharing a `name` are exclusive (one open at a time). `overlays.js`
animates the height.

## Events and API

| Event | Detail |
| --- | --- |
| `f5:open` | `{ component: 'dialog' \| 'drawer' \| 'popover' \| 'accordion', trigger }` |
| `f5:beforeclose` | `{ component, returnValue }`, cancelable: `preventDefault()` keeps a dialog or drawer open |
| `f5:close` | `{ component, returnValue }` |

```js
F5.on('#dlg-invite', 'beforeclose', e => { if (hasDraft()) e.preventDefault(); });
F5.on('#dlg-delete', 'close', e => { if (e.detail.returnValue === 'delete') remove(); });
```

```js
F5Overlay.open(dialog);
F5Overlay.close(dialog, returnValue);
F5Overlay.openPopover(trigger);
F5Overlay.tooltip.show(el);  F5Overlay.tooltip.hide();
F5Overlay.refresh(root);     // after adding overlays to the page
```
