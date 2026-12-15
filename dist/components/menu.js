/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
/* Framework5 — menus (popup / dropdown). Optional, like framework5.js.

   Markup:
     <button class="f5-btn" aria-haspopup="menu" aria-controls="sort-menu">Sort</button>
     <div class="f5-menu" id="sort-menu" popover="manual">
       <div class="f5-menu__list" role="menu" aria-label="Sort by">
         <button class="f5-menu__item" role="menuitemradio" aria-checked="true">
           <span class="f5-menu__icon"><span class="f5-icon">schedule</span></span>
           <span class="f5-menu__label">Newest</span>
         </button>
         ...
       </div>
     </div>

   The open menu and its trigger are ONE shape: the trigger's pill is a bump
   on top of (or below) the menu panel, joined by concave fillets, exactly
   like the loading overlay's circle and pill. The outline is a vector path
   (clip-path: path()) built here from the trigger's real size, so it is exact
   at every zoom; a 1px hairline follows it (the outline minus the same
   outline 1px further in, evenodd).

   The menu lives in the top layer (popover), so nothing can paint over it.
   It shows a ghost copy of the trigger in the bump (bodyless: the menu's
   surface is its body now); clicking the ghost closes the menu.

   Each side of the panel either runs flush with the trigger's side (the
   trigger's cap curves straight into the panel's edge) or stands out past
   it by at least the shoulder needed for a fillet + corner. Alignment:
   data-f5-align="start" (default) | "end" | "center" on the menu; it flips
   to the other side, and above the trigger, when the viewport runs out.

   Opening grows the panel out of the trigger: one progress value t scales
   the panel's width past the trigger, its height, its corner radius and the
   fillets together, so every frame is a valid, smooth outline. Reduced
   motion: no growth, a short fade.

   Keys: on the trigger, Enter/Space/ArrowDown open and focus the first item,
   ArrowUp the last. In the menu: arrows (wrapping), Home/End, type-ahead,
   Enter/Space activate, Escape closes and returns focus, Tab closes.
   Activating fires "f5:select" on the menu
   (detail: { component: 'menu', value, item, checked }).
   menuitemradio items in the same .f5-menu__group (or menu) are exclusive;
   menuitemcheckbox items toggle and keep the menu open.
*/
(() => {
  // Framework5 events go through window.F5.emit (events.js) when it is loaded.
  const emit = (el, t, d, o) => (window.F5 && window.F5.emit ? window.F5.emit(el, t, d, o)
    : el.dispatchEvent(new CustomEvent('f5:' + t, { bubbles: true, composed: true, cancelable: !!(o && o.cancelable), detail: d })));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MARGIN = 8;                // keep this far from the viewport edges
  const DUR = 240;                 // ms, open; close is a bit quicker
  const ITEMS = '.f5-menu__item:not([aria-disabled="true"]):not([disabled]):not([hidden])';
  let open = null;                 // the one open menu's state

  const num = (el, prop, fallback) => {
    const v = parseFloat(getComputedStyle(el).getPropertyValue(prop));
    return Number.isFinite(v) ? v : fallback;
  };
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ---- geometry --------------------------------------------------------
     Local frame: y grows downward, the trigger ("bump") is at the top and
     the panel below it. For a menu that opens upward the result is mirrored.
     The outline is a list of arcs, clockwise. Consecutive arcs are joined by
     straight lines; every join is tangent, so offsetting each arc's radius
     by o (convex: r - o, concave: r + o) at the same angles gives the outline
     o px further in — that is how the hairline's inner edge is made. */
  function outline(g, t) {
    const { bl, br, bt, bb, rb, L, R, B, Rm, f, flushL, flushR, gap } = g;
    // the panel's near edge sits `gap` past the bump (0 for a pill trigger, one
    // fillet for an icon circle, so the panel clears the rest of the button)
    const yT = bb + gap * t;
    // grow: panel width past the bump, height, corners and fillets all scale with t
    const L1 = flushL ? L : bl - (bl - L) * t;
    const R1 = flushR ? R : br + (R - br) * t;
    const B1 = yT + (B - g.yT) * t;
    const rm = Rm * t, ff = f * t;
    // a flush side's bottom corner starts as the trigger's own cap, so t = 0 is just the pill
    const rmR = flushR ? rb + (Rm - rb) * t : rm, rmL = flushL ? rb + (Rm - rb) * t : rm;
    const arcs = [];
    const arc = (cx, cy, r, a0, a1, concave = false) => arcs.push({ cx, cy, r, a0, a1, concave });
    const D = Math.PI / 2;

    // bump top-left, top-right (from the left side's angle π to 2π)
    arc(bl + rb, bt + rb, rb, Math.PI, 3 * D);
    arc(br - rb, bt + rb, rb, 3 * D, 4 * D);

    // right side
    if (flushR) {
      arc(R1 - rmR, B1 - rmR, rmR, 0, D);
    } else {
      const c = { x: br - rb, y: bb - rb };
      const fy = yT - ff;
      const dx = Math.sqrt(Math.max((rb + ff) ** 2 - (fy - c.y) ** 2, 0));
      const th = Math.atan2(fy - c.y, dx);                  // cap angle where the fillet touches
      arc(c.x, c.y, rb, 0, th);
      arc(c.x + dx, fy, ff, th + Math.PI, D, true);         // concave, runs back to straight down
      arc(R1 - rm, yT + rm, rm, 3 * D, 4 * D);
      arc(R1 - rm, B1 - rm, rm, 0, D);
    }
    // bottom-left corner
    arc(L1 + rmL, B1 - rmL, rmL, D, Math.PI);
    // left side
    if (!flushL) {
      const c = { x: bl + rb, y: bb - rb };
      const fy = yT - ff;
      const dx = Math.sqrt(Math.max((rb + ff) ** 2 - (fy - c.y) ** 2, 0));
      const th = Math.PI - Math.atan2(fy - c.y, dx);
      arc(L1 + rm, yT + rm, rm, Math.PI, 3 * D);
      arc(c.x - dx, fy, ff, D, th - Math.PI, true);
      arc(c.x, c.y, rb, th, Math.PI);
    }
    return arcs;
  }

  function pathOf(arcs, o, mirrorH, dy = 0) {
    const fx = v => v.toFixed(3);
    const Y = y => (mirrorH == null ? y : mirrorH - y) - dy;
    let d = '';
    arcs.forEach((a, i) => {
      const r = Math.max(a.concave ? a.r + o : a.r - o, 0);
      const p0 = [a.cx + r * Math.cos(a.a0), Y(a.cy + r * Math.sin(a.a0))];
      const p1 = [a.cx + r * Math.cos(a.a1), Y(a.cy + r * Math.sin(a.a1))];
      d += (i ? 'L' : 'M') + fx(p0[0]) + ' ' + fx(p0[1]);
      if (r > 0.001 && Math.abs(a.a1 - a.a0) > 1e-6) {
        let sweep = a.concave ? 0 : 1;
        if (mirrorH != null) sweep = 1 - sweep;
        const large = Math.abs(a.a1 - a.a0) > Math.PI ? 1 : 0;
        d += `A${fx(r)} ${fx(r)} 0 ${large} ${sweep} ${fx(p1[0])} ${fx(p1[1])}`;
      } else {
        d += 'L' + fx(p1[0]) + ' ' + fx(p1[1]);
      }
    });
    return d + 'Z';
  }

  /* ---- placement ------------------------------------------------------- */
  function place(st) {
    const { menu, trigger, list } = st;
    // every edge on a device pixel, so straight runs of the outline and its
    // hairline land on whole pixels (the ghost sits on the same snapped box)
    const dpr = devicePixelRatio || 1;
    const snap = v => Math.round(v * dpr) / dpr;
    const raw = st.anchor.getBoundingClientRect();
    const full = trigger.getBoundingClientRect();
    const tr = { left: snap(raw.left), top: snap(raw.top), right: snap(raw.right), bottom: snap(raw.bottom) };
    tr.width = tr.right - tr.left; tr.height = tr.bottom - tr.top;
    const vw = document.documentElement.clientWidth;
    // the floating navbar is the bottom of the usable screen: a panel opening
    // downward stops above it instead of drawing over it
    let vh = innerHeight;
    for (const nav of document.querySelectorAll('.f5-navbar')) {
      if (nav.contains(trigger) || getComputedStyle(nav).position !== 'fixed') continue;
      const nr = nav.getBoundingClientRect();
      if (nr.height && nr.top > innerHeight / 2) vh = Math.min(vh, nr.top - 4);
    }
    const cs = getComputedStyle(trigger);
    const rb = Math.min(parseFloat(getComputedStyle(st.anchor).borderTopLeftRadius) || 0, tr.height / 2, tr.width / 2);
    const Rm = num(menu, '--f5-menu-r', 30);
    let f = num(menu, '--f5-menu-fillet', 12);
    f = Math.min(f, rb);                                   // fillet must meet the cap's lower quarter
    // shoulder a fillet side needs: room for the fillet's foot and the panel's corner,
    // also while growing (see outline()), so take the larger of the two bounds
    // Icon circle: the panel drops below the button and the neck's fillets must
    // keep the carved ring around the circle its full width next to the pill's
    // tip. Smallest gap where the pill's tip stays `ring` clear of the fillet.
    let gap = 0;
    if (st.iconMode) {
      f = Math.min(num(menu, '--f5-menu-icon-fillet', 8), rb);
      const ring = num(document.documentElement, '--f5-carve-gap', 0.09) * full.height;
      const below = full.bottom - (tr.top + rb);                       // pill bottom, from the circle centre
      const tipX = Math.sqrt(Math.max((rb + ring) ** 2 - below ** 2, 0));
      for (gap = f; gap < 2 * f - 0.5; gap += 0.5) {
        const fy = rb + gap - f, fx = Math.sqrt((rb + f) ** 2 - fy ** 2);
        if (f - Math.hypot(fx - tipX, fy - below) >= ring) break;
      }
      gap = snap(gap);
    }
    const foot = Math.sqrt(Math.max((rb + f) ** 2 - (rb + gap - f) ** 2, 0));   // fillet foot, from the cap centre
    const shoulder = Math.ceil(Math.max(Rm + foot - rb, Rm + f)) + 1;

    // natural panel size
    Object.assign(list.style, { width: 'max-content', height: 'auto', insetInline: 'auto' });
    const natW = Math.ceil(list.getBoundingClientRect().width);
    const lcs = getComputedStyle(list);   // + the rim (a border, which scrollHeight leaves out)
    const natH = Math.ceil(list.scrollHeight + parseFloat(lcs.borderTopWidth) + parseFloat(lcs.borderBottomWidth));
    Object.assign(list.style, { width: '', insetInline: '' });
    const minW = num(menu, '--f5-menu-min-w', 200);
    // at least as wide as the whole button, so the panel spans under it
    let W = snap(Math.max(natW, minW, tr.width, full.width));

    // horizontal: flush on one side, fillet on the other (or both fillets when centred)
    const rtl = cs.direction === 'rtl';
    // an icon at the end of its button melts toward the label: panel runs back under the pill
    let align = menu.dataset.f5Align || (st.iconMode && trigger.classList.contains('f5-btn--icon-end') ? 'end' : 'start');
    if (rtl && align !== 'center') align = align === 'start' ? 'end' : 'start';
    W = Math.min(W, vw - 2 * MARGIN);
    const fit = (L) => L >= MARGIN - 0.5 && L + W <= vw - MARGIN + 0.5;
    const fixW = (single) => {                             // a fillet side needs at least `shoulder`
      const ext = W - tr.width;
      if (ext > 0.5 && ext < (single ? shoulder : 2 * shoulder)) W = tr.width + (single ? shoulder : 2 * shoulder);
    };
    let L;
    const tryStart = () => { fixW(true); return fit(tr.left) ? (L = tr.left, true) : false; };
    const tryEnd = () => { fixW(true); return fit(tr.right - W) ? (L = tr.right - W, true) : false; };
    const tryCenter = () => {
      fixW(false);
      const l = tr.left + tr.width / 2 - W / 2;
      return fit(l) ? (L = l, true) : false;
    };
    const order = align === 'center' ? [tryCenter, tryStart, tryEnd]
      : align === 'end' ? [tryEnd, tryStart, tryCenter] : [tryStart, tryEnd, tryCenter];
    if (!order.some(fn => fn())) {
      // nothing fits as is: clamp, then snap each side to flush or a full shoulder
      W = Math.min(W, vw - 2 * MARGIN);
      L = Math.min(Math.max(tr.left + tr.width / 2 - W / 2, MARGIN), vw - MARGIN - W);
      if (tr.left - L < shoulder) L = Math.min(tr.left, vw - MARGIN - W);
      if (L + W - tr.right < shoulder && L + W - tr.right > 0.5) W = tr.right - L;
    }
    L = snap(L); W = snap(W);
    const R = L + W;
    const flushL = Math.abs(L - tr.left) < 0.5, flushR = Math.abs(R - tr.right) < 0.5;

    // vertical: below unless only above has room
    const below = vh - tr.bottom - MARGIN - gap, above = tr.top - MARGIN - gap;
    const up = natH > below && above > below;
    const Hp = snap(Math.min(natH, Math.max(up ? above : below, 2 * Rm + 4)));
    list.style.height = Hp + 'px';

    // local geometry (trigger at the top, then mirrored if up)
    const H = tr.height + gap + Hp;
    const g = {
      bl: tr.left - L, br: tr.right - L, bt: 0, bb: tr.height, rb,
      L: 0, R: W, yT: tr.height + gap, B: H, Rm, f, flushL, flushR, gap,
    };
    st.g = g; st.up = up; st.H = H;
    Object.assign(menu.style, {
      left: L + 'px', top: (up ? tr.top - Hp - gap : tr.top) + 'px', width: W + 'px', height: H + 'px',
    });
    menu.classList.toggle('f5-menu--up', up);
    menu.style.setProperty('--f5-menu-bump-h', (tr.height + gap) + 'px');
    // ghost of the trigger, in the bump
    Object.assign(st.ghost.style, {
      left: g.bl + 'px', top: (up ? Hp + gap : 0) + 'px', width: tr.width + 'px', height: tr.height + 'px',
    });
    // the copy inside keeps the whole button's size, offset so its circle lands in the bump
    Object.assign(st.ghost.firstElementChild.style, {
      position: 'absolute', left: (snap(full.left) - tr.left) + 'px', top: (snap(full.top) - tr.top) + 'px',
      width: full.width + 'px', height: full.height + 'px',
    });
    draw(st, st.t);
  }

  function draw(st, t) {
    st.t = t;
    const arcs = outline(st.g, t);
    const m = st.up ? st.H : null;
    const outer = pathOf(arcs, 0, m);
    const inner = pathOf(arcs, 1, m);
    st.menu.style.setProperty('--f5-menu-shape', `path("${outer}")`);
    st.menu.style.setProperty('--f5-menu-line', `path(evenodd, "${outer} ${inner}")`);
    st.menu.style.setProperty('--f5-menu-list-shape', `path("${pathOf(arcs, 0, m, st.up ? 0 : st.g.yT)}")`);
    st.menu.style.setProperty('--f5-menu-t', t.toFixed(3));
  }

  function animate(st, to, done) {
    cancelAnimationFrame(st.raf);
    if (reduced()) { draw(st, to); done?.(); return; }
    const D0 = num(st.menu, '--f5-menu-dur', DUR);
    const from = st.t, dur = (to > from ? D0 : D0 * 0.75) * Math.abs(to - from);
    const t0 = performance.now();
    const step = () => {
      const k = Math.min((performance.now() - t0) / Math.max(dur, 1), 1);
      draw(st, from + (to - from) * (to > from ? ease(k) : 1 - ease(1 - k)));
      if (k < 1) st.raf = requestAnimationFrame(step);
      else done?.();
    };
    st.raf = requestAnimationFrame(step);
  }

  /* ---- open / close ---------------------------------------------------- */
  const itemsOf = list => [...list.querySelectorAll(ITEMS)];

  function show(trigger, focusWhich) {
    const menu = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!menu) return;
    if (open && open.menu === menu) return;
    if (open) hide(false);
    const list = menu.querySelector('.f5-menu__list') || menu;

    let ghost = menu.querySelector(':scope > .f5-menu__ghost');
    if (!ghost) { ghost = document.createElement('div'); ghost.className = 'f5-menu__ghost'; menu.prepend(ghost); }
    const copy = trigger.cloneNode(true);
    ['id', 'aria-haspopup', 'aria-controls', 'aria-expanded', 'aria-label', 'aria-labelledby'].forEach(a => copy.removeAttribute(a));
    copy.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    copy.setAttribute('tabindex', '-1');
    copy.setAttribute('aria-hidden', 'true');
    copy.classList.remove('is-melted-away', 'is-icon-melted');
    copy.classList.add('is-melted');
    ghost.replaceChildren(copy);
    ghost.setAttribute('aria-hidden', 'true');

    // a button with an icon circle melts from the circle alone; the pill stays put
    const icon = trigger.querySelector(':scope > .f5-btn__icon');
    const iconMode = !!icon && !trigger.classList.contains('f5-btn--icon');
    const anchor = iconMode ? icon : trigger;
    menu.classList.toggle('f5-menu--from-icon', iconMode);
    const st = { menu, trigger, list, ghost, anchor, iconMode, t: 0, raf: 0 };
    open = st;
    if (menu.showPopover && menu.hasAttribute('popover')) { try { menu.showPopover(); } catch {} }
    menu.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    trigger.classList.add(iconMode ? 'is-icon-melted' : 'is-melted-away');
    place(st);
    animate(st, 1);

    const items = itemsOf(list);
    const target = focusWhich === 'last' ? items[items.length - 1]
      : focusWhich === 'checked' ? (items.find(i => i.getAttribute('aria-checked') === 'true') || items[0])
      : items[0];
    items.forEach(i => { i.tabIndex = -1; });
    if (target) target.focus({ preventScroll: true });
    else menu.focus?.({ preventScroll: true });
  }

  function hide(returnFocus = true) {
    const st = open;
    if (!st) return;
    open = null;
    st.trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) st.trigger.focus({ preventScroll: true });
    st.menu.classList.add('is-closing');
    animate(st, 0, () => {
      st.menu.classList.remove('is-open', 'is-closing');
      if (open?.trigger !== st.trigger) st.trigger.classList.remove('is-melted-away', 'is-icon-melted');
      if (st.menu.hidePopover && st.menu.hasAttribute('popover')) { try { st.menu.hidePopover(); } catch {} }
    });
  }

  function activate(item) {
    const st = open;
    if (!st || item.matches('[aria-disabled="true"], [disabled]')) return;
    const role = item.getAttribute('role');
    let checked;
    if (role === 'menuitemradio') {
      const scope = item.closest('.f5-menu__group, [role="group"]') || st.list;
      scope.querySelectorAll('[role="menuitemradio"]').forEach(i => i.setAttribute('aria-checked', String(i === item)));
      checked = true;
    } else if (role === 'menuitemcheckbox') {
      checked = item.getAttribute('aria-checked') !== 'true';
      item.setAttribute('aria-checked', String(checked));
    }
    const value = item.dataset.value || (item.querySelector('.f5-menu__label') || item).textContent.trim();
    emit(st.menu, 'select', { component: 'menu', value, item, checked });
    if (role !== 'menuitemcheckbox') hide(true);
  }

  /* ---- events ---------------------------------------------------------- */
  const triggerOf = el => el?.closest?.('[aria-haspopup="menu"][aria-controls]');

  document.addEventListener('click', e => {
    const trig = triggerOf(e.target);
    if (trig) {
      if (open && open.trigger === trig) hide(true);
      else show(trig, e.detail === 0 ? 'first' : 'checked');
      return;
    }
    if (!open) return;
    if (e.target.closest('.f5-menu__ghost') && open.menu.contains(e.target)) { hide(true); return; }
    const item = e.target.closest('.f5-menu__item');
    if (item && open.menu.contains(item)) activate(item);
  });

  // click outside closes; focus goes wherever the click puts it
  document.addEventListener('pointerdown', e => {
    if (!open) return;
    if (open.menu.contains(e.target) || open.trigger.contains(e.target)) return;
    hide(false);
  }, true);

  document.addEventListener('keydown', e => {
    const trig = triggerOf(e.target);
    if (trig && !open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      show(trig, e.key === 'ArrowUp' ? 'last' : 'first');
      return;
    }
    if (!open || !open.menu.contains(e.target)) {
      if (open && e.key === 'Escape') { e.preventDefault(); hide(true); }
      return;
    }
    const items = itemsOf(open.list);
    const i = items.indexOf(document.activeElement);
    const go = n => { e.preventDefault(); items[(n + items.length) % items.length]?.focus(); };
    switch (e.key) {
      case 'ArrowDown': return go(i + 1);
      case 'ArrowUp': return go(i < 0 ? -1 : i - 1);
      case 'Home': case 'PageUp': return go(0);
      case 'End': case 'PageDown': return go(-1);
      case 'Escape': e.preventDefault(); return hide(true);
      case 'Tab': return hide(false);
      case 'Enter': case ' ':
        if (i >= 0) { e.preventDefault(); activate(items[i]); }
        return;
    }
    // type-ahead: first item after the current one whose label starts with the typed text
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const st = open;
      clearTimeout(st.typeT);
      st.typed = (st.typed || '') + e.key.toLowerCase();
      st.typeT = setTimeout(() => { st.typed = ''; }, 600);
      const label = it => (it.querySelector('.f5-menu__label')?.textContent || it.textContent).trim().toLowerCase();
      const rot = [...items.slice(i + 1), ...items.slice(0, i + 1)];
      const hit = rot.find(it => label(it).startsWith(st.typed)) || (st.typed.length === 1 ? null : rot.find(it => label(it).startsWith(e.key.toLowerCase())));
      if (hit) { e.preventDefault(); hit.focus(); }
    }
  });

  // pointer moves focus, like native menus (so hover and keyboard share one highlight)
  document.addEventListener('pointermove', e => {
    if (!open || e.pointerType === 'touch') return;
    const item = e.target.closest?.('.f5-menu__item');
    if (item && open.menu.contains(item) && item.matches(ITEMS) && document.activeElement !== item) item.focus({ preventScroll: true });
  });

  // keep it attached while the page scrolls or resizes; close if the trigger leaves the screen
  const follow = () => {
    if (!open) return;
    const r = open.trigger.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width === 0) { hide(false); return; }
    place(open);
  };
  addEventListener('scroll', follow, { passive: true, capture: true });
  addEventListener('resize', follow);

  // wire up triggers
  const init = root => root.querySelectorAll('[aria-haspopup="menu"][aria-controls]').forEach(t => {
    if (!t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(document));
  else init(document);

  window.F5Menu = { open: (trigger, which) => show(trigger, which), close: () => hide(true), outline, pathOf };
})();
