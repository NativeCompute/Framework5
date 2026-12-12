# Menus

A popup menu and the button that opened it are **one shape**: the trigger's
pill becomes a bump on the panel's edge, joined to it by concave fillets, with
one 1px hairline around the whole outline. Needs `menu.js` (styles in
`menu.css`).

```html
<button class="f5-btn" aria-haspopup="menu" aria-controls="sort-menu">
  <span class="f5-btn__label">Sort</span>
</button>

<div class="f5-menu" id="sort-menu" popover="manual" data-f5-align="start">
  <div class="f5-menu__list" role="menu" aria-label="Sort by">
    <p class="f5-menu__heading">Order</p>
    <button class="f5-menu__item" role="menuitemradio" aria-checked="true" data-value="newest">
      <span class="f5-menu__icon"><span class="f5-icon" aria-hidden="true">schedule</span></span>
      <span class="f5-menu__label">Newest</span>
      <span class="f5-icon f5-menu__check" aria-hidden="true">check</span>
    </button>
    <button class="f5-menu__item" role="menuitemradio" aria-checked="false" data-value="name">
      <span class="f5-menu__icon"><span class="f5-icon" aria-hidden="true">sort_by_alpha</span></span>
      <span class="f5-menu__label">Name</span>
      <span class="f5-menu__hint">A–Z</span>
    </button>
    <hr class="f5-menu__sep">
    <button class="f5-menu__item f5-menu__item--danger" role="menuitem">
      <span class="f5-menu__icon"><span class="f5-icon" aria-hidden="true">delete</span></span>
      <span class="f5-menu__label">Delete view</span>
    </button>
  </div>
</div>
```

## Parts

| Class | Role |
| --- | --- |
| `.f5-menu` | the panel; `popover="manual"` puts it in the top layer |
| `.f5-menu__list` | the darker inset body (`role="menu"`) |
| `.f5-menu__item` | 44px item pill (`menuitem`, `menuitemradio`, `menuitemcheckbox`) |
| `.f5-menu__icon` | 32px icon circle inside the item |
| `.f5-menu__label` | label |
| `.f5-menu__hint` | quiet text at the end (shortcut, count) |
| `.f5-menu__check` | the check shown on checked items |
| `.f5-menu__group` | groups `menuitemradio` items that exclude each other |
| `.f5-menu__heading` | small group heading |
| `.f5-menu__sep` | separator |
| `.f5-menu__item--danger` | destructive item |
| `.f5-menu-chevron` | an icon in the trigger that turns over while open |

## Geometry

Panel radius 36, an 8px rim, a darker inset body of radius 28 (like a
widget), item pills of radius 22 inset by 6; icon circles of 32 inside the 44px
item. Checked items (`aria-checked="true"`) are solid accent.

Each side of the panel either runs flush with the trigger's side (the
trigger's cap curves straight into the panel's edge) or stands out by a full
shoulder. The outline is a vector `clip-path: path()` built from the
trigger's real size and snapped to device pixels. A button with an icon
circle melts from the circle only.

## Placement

| Option | Effect |
| --- | --- |
| `data-f5-align="start"` (default) / `"end"` / `"center"` | which side of the trigger the panel lines up with |
| automatic | flips to the other side, and above the trigger (`.f5-menu--up`), when the viewport runs out |

The menu shows a bodyless ghost of the trigger in the bump (`.f5-menu__ghost`);
clicking it closes the menu. The real trigger is hidden until the closing
animation ends.

## Motion

Opening grows the panel out of the trigger: width, height, corner radius and
fillets follow one progress value, so every frame is a valid outline. Under
reduced motion it only fades.

## Keyboard

| Where | Keys |
| --- | --- |
| Trigger | Enter, Space, ArrowDown open and focus the first item; ArrowUp the last |
| Menu | arrows move (wrapping), Home/End, type-ahead, Enter/Space activate, Escape closes and returns focus, Tab closes |

`menuitemradio` items in the same `.f5-menu__group` (or the whole menu)
exclude each other. `menuitemcheckbox` items toggle and keep the menu open.

## Events and API

Activating an item fires `f5:select` on the menu:

```js
F5.on('#sort-menu', 'select', e => {
  e.detail.value;     // data-value, or the label text
  e.detail.item;      // the item element
  e.detail.checked;   // for radio and checkbox items
});
```

Opening and closing fire `f5:open` / `f5:close` with `component: 'menu'`.

```js
F5Menu.open(trigger);   // open the menu the trigger controls
F5Menu.close();         // close the open menu
```

`F5Menu.outline` and `F5Menu.pathOf` expose the melt geometry; the searchable
select, date picker, popovers and alert dialogs reuse it.
