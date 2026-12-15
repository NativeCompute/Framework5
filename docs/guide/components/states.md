# Feedback and states

Toasts, alerts and banners tell people what happened. Spinners, busy buttons,
skeletons and the loading overlay say "wait". Error, warning and empty states
say what's wrong or missing, and always offer a way forward.

## Which one?

| Situation | Use |
| --- | --- |
| Under 400ms | nothing |
| An action is running | busy button |
| Content is arriving | skeletons |
| A page or container is blocked | loading overlay |
| A long, measurable wait | progress bar with a label ([Data display](data-display.md#progress)) |
| Something happened | toast |
| Something to know on this page | alert or banner |
| Nothing here yet | empty state |
| Content can't load | error state or error page |

## Toasts

Compact, glass notifications stacked at the bottom, above the navbar. A toast
is no taller than its icon circle: a title and at most one short line.

A toast arrives in three beats, all eased in and out: its icon circle
scales in, the pill grows sideways out of it from the centre (the icon riding its leading
end with the carve around it), then the title, text and buttons fade in.
A toast without an icon opens from a dot to a circle and grows the same way.
Reduced motion, or `.f5-toast--static`: it appears at once. One registered
number, `--f5-toast-t` (0 to 1 over `--f5-dur-toast`, 460ms, on the curve `--f5-ease-melt`), drives all
three beats and rests at 1, so nothing is left applied afterwards.

From code (`toast.js`, after `events.js`):

```js
F5.toast.success('Changes saved', 'Your profile is up to date.');

const t = F5.toast({
  title: 'Moved to trash',
  icon: 'delete',
  action: { label: 'Undo', onClick: () => restore(file) },
});

F5.toast.error("You're offline", "We'll send it when you reconnect.", { id: 'offline', duration: 0 });

F5.toast.promise(save(), {
  loading: 'Saving…',
  success: 'Saved',
  error: e => ({ title: "Couldn't save", text: e.message }),
});
```

| Option | Meaning |
| --- | --- |
| `title` | required; one line, ellipsized |
| `text` | optional second line |
| `tone` | `neutral` (default), `success`, `danger`, `warning`, `accent` |
| `icon` | a Material Symbols name (each tone has a default) |
| `action` | `{ label, onClick(toast, event) }`, one at most; return `false` to keep the toast open |
| `close` | show the × button (default: yes, unless there is an action) |
| `duration` | ms before it leaves; `0` = stays. Default grows with the text (4 to 9 s), at least 8 s with an action or for danger |
| `id` | a second toast with the same id updates the first instead of stacking |

`F5.toast()` returns a handle: `update({…})`, `dismiss()`, `closed` (a promise
of the reason) and `el`. Shortcuts: `.success`, `.error`, `.warning`, `.info`
(`(title, text?, options?)`), `.promise`, `.dismissAll()`,
`.config({ max: 3, hotkey: 'alt+t' })`. `F5.notify` is the same function.

At most `max` toasts show at once (two on a phone held sideways); the rest
queue. On touch, swipe a toast sideways to dismiss it (`f5:close` reason
`'swipe'`). On phones a long message wraps to a second line.

From markup, no code:

```html
<button data-f5-toast="Link copied" data-f5-toast-text="Paste it anywhere"
        data-f5-toast-tone="success" data-f5-toast-icon="link">Copy link</button>
```

Behaviour:

- The newest toast sits nearest the navbar; older ones glide up. At most 3 on
  screen, the rest queue.
- Auto-dismiss pauses while the pointer is over the toasts, while focus is in
  them and while the tab is hidden.
- Alt+T focuses the newest toast; Escape closes the focused one and returns
  focus.
- Each toast is announced once through `F5.announce` (danger assertively).
- Events: `f5:open` / `f5:close` `{ component: 'toast', toast, reason }` and
  a cancelable `f5:action` `{ component: 'toast', action, toast }`.
- Reduced motion: a short fade only.

Static markup (`components.css`, styles shared with code toasts):

```html
<div class="f5-toast-region">
  <div class="f5-toast f5-toast--success" role="status">
    <span class="f5-toast__icon"><span class="f5-icon" aria-hidden="true">check</span></span>
    <span class="f5-toast__body"><span class="f5-toast__title">Changes saved</span><span class="f5-toast__text">Your profile is up to date.</span></span>
    <button class="f5-toast__close" aria-label="Dismiss"><span class="f5-icon" aria-hidden="true">close</span></button>
  </div>
</div>
```

Tones `--success`, `--danger`, `--warning`, `--accent`; `--static` places a
toast in the flow (docs). Toasts already in `.f5-toast-region` on load get
working close buttons and leave after `data-f5-duration` ms if set.

## Alerts and banners

The icon circle (44px) sits in the box's top-left corner with the corner's
radius (box radius 22), and the box is carved around it with the button's ring
and fillets. A one-line alert is exactly a carved pill.

```html
<div class="f5-alert f5-alert--warning" role="status">
  <span class="f5-alert__icon"><span class="f5-icon" aria-hidden="true">schedule</span></span>
  <div class="f5-alert__body">
    <strong class="f5-alert__title">Your trial ends in 3 days</strong>
    <p class="f5-alert__text">Pick a plan to keep your dashboards.</p>
    <div class="f5-alert__actions">…</div>
  </div>
  <button class="f5-alert__close" aria-label="Dismiss"><span class="f5-icon" aria-hidden="true">close</span></button>
</div>
```

| Class | Effect |
| --- | --- |
| `--success`, `--warning`, `--danger` | tone mixed into the surface (opaque) |
| `--accent` | solid accent circle; counts as the view's accent |
| `--banner` | full width, actions at the end of the line, in the page flow (never pinned) |
| `__list` | a list of links (form errors summary) |
| `__close` | 36px circle, 4px in: concentric with the corner |

Use `role="status"` for information and `role="alert"` for errors.

## Spinner

The loader's spinner at any size: an accent arc with round ends on an opaque
track.

```html
<span class="f5-spinner" role="status" aria-label="Loading"></span>
<span class="f5-inline-loading" role="status"><span class="f5-spinner" aria-hidden="true"></span>Saving changes…</span>
```

Sizes `--sm` 16, default 24, `--lg` 40, `--xl` 56, or `--d`. `--ink` draws it
in the current text colour.

## Busy button

`aria-busy="true"` on a `.f5-btn`: the icon circle spins and the glyph fades;
the width doesn't change. See [Buttons](buttons.md#busy).

## Skeletons

Opaque surface-2 placeholders with one shimmer band shared by the whole page.

```html
<div class="f5-widget__body" aria-busy="true">
  <div aria-hidden="true">
    <div class="f5-skeleton-row">
      <span class="f5-skeleton f5-skeleton--circle"></span>
      <div class="f5-skeleton-lines">
        <span class="f5-skeleton f5-skeleton--text"></span>
        <span class="f5-skeleton f5-skeleton--text"></span>
      </div>
    </div>
  </div>
</div>
```

Variants `--text`, `--title`, `--circle`, `--pill`, `--stat`; layouts
`.f5-skeleton-lines`, `.f5-skeleton-row`. Blocks take the widget body's
concentric child radius. Mark the region `aria-busy="true"` and the
placeholders `aria-hidden`. Reduced motion: no shimmer.

## Loading overlay

Dims what is behind with the scrim and centres the loader: a spinner on a
round backing and "Loading" on a pill, melted into one shape.

```html
<div class="f5-loading" role="status" aria-live="polite">
  <div class="f5-loader">
    <span class="f5-loader__spinner" aria-hidden="true"></span>
    <span class="f5-loader__text">Loading</span>
  </div>
</div>
```

`.f5-loading` covers the page; `.f5-loading--inline` covers its container.
Scale everything with `--f5-loader-u` (default 1px). Reduced motion: the
spinner turns slowly.

## Error and warning states

The loader's melted shape, for problems on the page. A big emblem in the page
accent melts into a pill that holds the title, text and actions.

```html
<div class="f5-errorstate f5-errorstate--critical" role="alert">
  <span class="f5-errorstate__icon" aria-hidden="true"><span class="f5-icon">close</span></span>
  <strong class="f5-errorstate__title">Couldn't load this page</strong>
  <span class="f5-errorstate__text">Check your connection, then try again.</span>
  <div class="f5-errorstate__actions"><button class="f5-btn f5-btn--primary">Try again</button></div>
</div>
```

| Class | Effect |
| --- | --- |
| `--warning` | not that bad: a warning triangle on a backing that follows it (use `role="status"`) |
| `--critical` | bad: a circle with an X (use `role="alert"`) |
| `--empty` | nothing here yet: the critical shape with a neutral emblem |
| `--compact` | title-only, short title: a pill narrower than the emblem (added by `framework5.js` when it fits) |
| `--sm` | 0.8 scale, for inside widgets; text keeps its size |
| `__actions` | buttons inside the pill, evenly spaced |

The pill hugs its text; emblems are large (triangle 136px wide, circle 112px).
Outlines are vector paths from `tools/build-errors.py`.

## Empty state

```html
<div class="f5-errorstate f5-errorstate--empty">
  <span class="f5-errorstate__icon" aria-hidden="true"><span class="f5-icon">receipt_long</span></span>
  <strong class="f5-errorstate__title">No invoices yet</strong>
  <span class="f5-errorstate__text">Invoices you send will show up here.</span>
  <div class="f5-errorstate__actions"><a class="f5-btn f5-btn--primary" href="/invoices/new">…New invoice</a></div>
</div>
```

Every empty state suggests the first action. For a filter with no results,
say so and offer to clear the filter.

## Error page

`mockups/error.html` is a full 404 page (and `#500` for a server error) built
from these pieces: calm, specific, with a way back. Never a dead end.

## Field states

See [Forms](forms.md#field-label-hint-and-error): errored labels take the
danger tone; `.f5-input-wrap--end` holds a trailing spinner or
`.f5-input-status` icon.
