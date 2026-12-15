/*! Framework5 v1.0.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
/* Framework5 — overlays. Optional, like framework5.js. Load after menu.js
   (popovers and the alert emblem reuse its melt geometry):
     <script src="framework5/framework5.js" defer></script>
     <script src="framework5/menu.js" defer></script>
     <script src="framework5/overlays.js" defer></script>

   1. Dialogs and drawers (<dialog class="f5-modal"> / <dialog class="f5-drawer">)
      - open: data-f5-open="id" (framework5.js) or F5Overlay.open(dialog)
      - close with an exit animation: data-f5-close, Escape, a click on the
        backdrop (not for role="alertdialog": a destructive question needs
        an answer), or F5Overlay.close(dialog, returnValue).
        A <form method="dialog"> inside closes it with the button's value.
      - focus: showModal() traps it and gives it back to the opener.
      - type-to-confirm: <input data-f5-confirm="Kestrel"> enables the
        button that names it with data-f5-requires="inputId" once the
        phrase is typed (case and outer spaces ignored).
      - drawer on phones = bottom sheet: drag the grabber or head down to
        dismiss (past 96px or a quick flick), anything less springs back.
   2. Alert dialog emblem (.f5-modal--alert): draws the bump + panel as one
      outline (clip-path path + 1px hairline), refitted on resize.
   3. Popovers (.f5-menu.f5-popover, trigger aria-haspopup="dialog"
      aria-controls): open/close through F5Menu so they melt like menus;
      focus moves to the first field or button; Tab past either end closes
      and returns to the trigger; arrow keys stay with the content;
      [data-f5-close] inside closes.
   4. Floating tooltips: data-f5-tooltip="Text" (+ data-f5-shortcut="⌘C").
   5. Accordions: <details class="f5-accordion__item"> open and close with
      a height animation; name="" groups stay exclusive.
*/
(() => {
  // Framework5 events go through window.F5.emit (events.js) when it is loaded.
  const emit = (el, t, d, o) => (window.F5 && window.F5.emit ? window.F5.emit(el, t, d, o)
    : el.dispatchEvent(new CustomEvent('f5:' + t, { bubbles: true, composed: true, cancelable: !!(o && o.cancelable), detail: d })));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OVERLAY = 'dialog.f5-modal, dialog.f5-drawer';
  const FOCUSABLE = 'input:not([type="hidden"]):not([hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

  /* ======================================================================
     1. Dialogs and drawers
     ====================================================================== */
  function openDialog(d) {
    if (!d || d.open) return;
    d.classList.remove('is-closing');
    d.style.translate = '';
    d.dataset.f5Emits = 'lifecycle';
    d.showModal();
    emit(d, 'open', { component: kindOf(d), trigger: document.activeElement !== document.body ? document.activeElement : null });
  }
  const kindOf = d => (d.classList.contains('f5-drawer') ? 'drawer' : 'dialog');

  function closeDialog(d, value) {
    if (!d || !d.open || d.classList.contains('is-closing')) return;
    // cancelable: a page can keep the dialog open (unsaved input, …)
    if (!emit(d, 'beforeclose', { component: kindOf(d), returnValue: value }, { cancelable: true })) return;
    const finish = () => {
      d.classList.remove('is-closing', 'is-settling');
      d.style.translate = '';
      d.close(value);
      resetConfirm(d);
    };
    d.classList.add('is-closing');
    let done = false;
    const end = e => { if (e && e.target !== d) return; if (done) return; done = true; d.removeEventListener('animationend', end); finish(); };
    d.addEventListener('animationend', end);
    setTimeout(end, 400);   // in case no animation runs
  }

  // Every close path ends in the native close event: report it once as f5:close.
  document.addEventListener('close', e => {
    const d = e.target;
    if (d.matches?.(OVERLAY) && d.dataset.f5Emits) emit(d, 'close', { component: kindOf(d), returnValue: d.returnValue });
  }, true);

  // Escape: animate instead of the native instant close
  document.addEventListener('cancel', e => {
    const d = e.target;
    if (!d.matches?.(OVERLAY)) return;
    e.preventDefault();
    closeDialog(d);
  }, true);

  // a <form method="dialog"> closes the dialog: animate that too
  document.addEventListener('submit', e => {
    const form = e.target;
    if (form.method !== 'dialog') return;
    const d = form.closest(OVERLAY); if (!d) return;
    e.preventDefault();
    closeDialog(d, e.submitter?.value ?? '');
  }, true);

  // data-f5-close (framework5.js closes instantly; we get there first) and backdrop clicks
  document.addEventListener('click', e => {
    const closer = e.target.closest?.('[data-f5-close]');
    if (closer) {
      const d = closer.closest(OVERLAY);
      if (d) { e.stopPropagation(); closeDialog(d, closer.value || ''); return; }
      const pop = closer.closest('.f5-popover');
      if (pop) { e.stopPropagation(); window.F5Menu?.close(); return; }
    }
    const d = e.target;
    if (d.matches?.(OVERLAY) && d.open && d.getAttribute('role') !== 'alertdialog' && e.detail > 0) {
      const r = d.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closeDialog(d);
    }
  }, true);

  /* ---- type-to-confirm --------------------------------------------------- */
  const norm = s => (s || '').trim().replace(/\s+/g, ' ').toLowerCase();
  function checkConfirm(input) {
    const ok = norm(input.value) === norm(input.dataset.f5Confirm);
    document.querySelectorAll(`[data-f5-requires="${CSS.escape(input.id)}"]`).forEach(b => { b.disabled = !ok; });
  }
  function resetConfirm(root) {
    root.querySelectorAll('input[data-f5-confirm]').forEach(i => { i.value = ''; checkConfirm(i); });
  }
  document.addEventListener('input', e => { if (e.target.matches?.('input[data-f5-confirm]')) checkConfirm(e.target); });

  /* ---- drag a bottom sheet down to dismiss --------------------------------- */
  const sheetMode = () => (window.F5?.below ? window.F5.below('md') : matchMedia('(max-width: 640px)').matches);
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const d = e.target.closest?.('dialog.f5-drawer[open]');
    if (!d || !sheetMode() || d.classList.contains('is-closing')) return;
    if (!e.target.closest('.f5-drawer__grab, .f5-drawer__head') || e.target.closest('button, a, input, select, textarea')) return;
    drag = { d, y0: e.clientY, t0: performance.now(), dy: 0, id: e.pointerId };
    d.classList.add('is-dragging');
    d.setPointerCapture?.(e.pointerId);
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    drag.dy = dy > 0 ? dy : dy / 6;   // up: a little give, then it resists
    drag.d.style.translate = `0 ${drag.dy}px`;
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { d, dy, t0 } = drag; drag = null;
    d.classList.remove('is-dragging');
    const v = dy / Math.max(performance.now() - t0, 1);   // px per ms
    if (dy > 96 || (dy > 24 && v > 0.6)) {
      // carry on from where the finger left it
      const h = d.getBoundingClientRect().height;
      d.classList.add('is-settling');
      d.style.translate = `0 ${h + 8}px`;
      setTimeout(() => { d.classList.remove('is-settling'); d.close(); d.style.translate = ''; resetConfirm(d); }, 200);
    } else {
      d.classList.add('is-settling');
      d.style.translate = '0 0';
      setTimeout(() => { d.classList.remove('is-settling'); d.style.translate = ''; }, 220);
    }
  };
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  /* ======================================================================
     2. Alert emblem: bump + panel as one melted outline
     ====================================================================== */
  function shapeAlert(d) {
    const M = window.F5Menu; if (!M?.outline) return;
    const emblem = d.querySelector(':scope > .f5-modal__emblem'); if (!emblem) return;
    const W = d.offsetWidth, H = d.offsetHeight; if (!W || !H) return;
    const cs = getComputedStyle(d);
    const E = emblem.offsetWidth, rb = E / 2;
    const Rm = parseFloat(cs.borderTopLeftRadius) || parseFloat(cs.getPropertyValue('--f5-r')) || 32;
    const drop = parseFloat(cs.getPropertyValue('--f5-emblem-drop')) || 32;
    const f = Math.max(rb - drop, 4);
    const bl = emblem.offsetLeft, br = bl + E;
    const gap = -drop;
    const g = { bl, br, bt: 0, bb: E, rb, L: 0, R: W, yT: E + gap, B: H, Rm, f, flushL: false, flushR: false, gap };
    const arcs = M.outline(g, 1);
    const outer = M.pathOf(arcs, 0), inner = M.pathOf(arcs, 1);
    d.style.setProperty('--f5-ov-shape', `path("${outer}")`);
    d.style.setProperty('--f5-ov-line-shape', `path(evenodd, "${outer} ${inner}")`);
    d.classList.add('has-shape');
  }
  const alertRO = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => shapeAlert(e.target))) : null;

  /* ======================================================================
     3. Popovers (melting, through menu.js)
     ====================================================================== */
  const popOf = t => document.getElementById(t.getAttribute('aria-controls'));
  const popTrigger = el => {
    const t = el?.closest?.('[aria-haspopup="dialog"][aria-controls]');
    if (!t || t.closest('.f5-menu__ghost')) return null;
    return popOf(t)?.classList.contains('f5-popover') ? t : null;
  };
  const isOpen = pop => pop.classList.contains('is-open') && !pop.classList.contains('is-closing');
  const focusables = root => [...root.querySelectorAll(FOCUSABLE)].filter(el => !el.closest('.f5-menu__ghost') && el.getClientRects().length);

  function openPop(t) {
    const pop = popOf(t), M = window.F5Menu;
    if (!M) return;
    if (!pop.hasAttribute('tabindex')) pop.tabIndex = -1;
    M.open(t);
    const target = pop.querySelector('[autofocus]') || focusables(pop.querySelector('.f5-menu__list') || pop)[0];
    (target || pop).focus({ preventScroll: true });
  }

  document.addEventListener('click', e => {
    const t = popTrigger(e.target); if (!t) return;
    if (t.disabled) return;
    if (isOpen(popOf(t))) window.F5Menu?.close();
    else openPop(t);
  });
  document.addEventListener('keydown', e => {
    const t = popTrigger(e.target);
    if (t && e.key === 'ArrowDown' && !isOpen(popOf(t))) { e.preventDefault(); openPop(t); }
  }, true);

  function wirePopover(pop) {
    if (pop._f5ov) return; pop._f5ov = true;
    // keys inside the content stay with it (menu.js would treat arrows,
    // Enter and letters as menu navigation); Escape goes on to menu.js
    pop.addEventListener('keydown', e => {
      if (e.key === 'Escape') return;
      if (e.key === 'Tab') {
        const list = focusables(pop.querySelector('.f5-menu__list') || pop);
        const first = list[0], last = list[list.length - 1];
        const out = !list.length || (e.shiftKey ? document.activeElement === first || document.activeElement === pop : document.activeElement === last);
        if (out) { e.preventDefault(); e.stopPropagation(); window.F5Menu?.close(); }
        else e.stopPropagation();
        return;
      }
      e.stopPropagation();
    });
  }

  /* ======================================================================
     4. Floating tooltips
     ====================================================================== */
  const SHOW_DELAY = 400, WARM = 600, GAP = 10, EDGE = 8;
  let tip = null, tipFor = null, tipTimer = 0, hideTimer = 0, lastHidden = 0;

  function tipEl() {
    if (tip) return tip;
    tip = document.createElement('div');
    tip.className = 'f5-tip';
    tip.id = 'f5-tip';
    tip.setAttribute('role', 'tooltip');
    if ('popover' in HTMLElement.prototype) tip.setAttribute('popover', 'manual');
    tip.addEventListener('pointerenter', () => clearTimeout(hideTimer));
    tip.addEventListener('pointerleave', () => scheduleHide());
    document.body.append(tip);
    return tip;
  }

  function placeTip(host) {
    const r = host.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const prefer = host.dataset.f5TooltipSide === 'below' ? 'below' : 'above';
    let below = prefer === 'below';
    if (!below && r.top - GAP - h < EDGE) below = true;
    else if (below && r.bottom + GAP + h > innerHeight - EDGE && r.top - GAP - h >= EDGE) below = false;
    const cx = r.left + r.width / 2;
    const left = Math.round(Math.min(Math.max(cx - w / 2, EDGE), vw - EDGE - w));
    const top = Math.round(below ? r.bottom + GAP : r.top - GAP - h);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    // the nub keeps pointing at the trigger, but stays on the straight part of the pill
    const half = h / 2 + 6;
    tip.style.setProperty('--f5-nub-x', Math.min(Math.max(cx - left, half), w - half) + 'px');
    tip.classList.toggle('f5-tip--below', below);
  }

  function showTip(host, now) {
    clearTimeout(tipTimer); clearTimeout(hideTimer);
    const go = () => {
      const t = tipEl();
      if (tipFor && tipFor !== host) tipFor.removeAttribute('aria-describedby');
      tipFor = host;
      const text = host.dataset.f5Tooltip, key = host.dataset.f5Shortcut;
      t.replaceChildren(Object.assign(document.createElement('span'), { textContent: text }));
      if (key) t.append(Object.assign(document.createElement('kbd'), { textContent: key }));
      // the tooltip names an icon-only control; otherwise it describes it
      const name = host.getAttribute('aria-label') || host.textContent.trim();
      if (!name) host.setAttribute('aria-label', text);
      else if (norm(name) !== norm(text)) host.setAttribute('aria-describedby', 'f5-tip');
      try { t.showPopover?.(); } catch {}
      t.classList.remove('is-leaving');
      placeTip(host);
      requestAnimationFrame(() => t.classList.add('is-shown'));
    };
    if (now || performance.now() - lastHidden < WARM || (tip && tip.classList.contains('is-shown'))) go();
    else tipTimer = setTimeout(go, SHOW_DELAY);
  }

  function hideTip() {
    clearTimeout(tipTimer); clearTimeout(hideTimer);
    if (!tip || !tipFor) return;
    tipFor.removeAttribute('aria-describedby');
    tipFor = null;
    if (tip.classList.contains('is-shown')) lastHidden = performance.now();
    tip.classList.remove('is-shown');
    tip.classList.add('is-leaving');
    setTimeout(() => {
      if (tipFor) return;
      tip.classList.remove('is-leaving');
      try { tip.hidePopover?.(); } catch {}
    }, 160);
  }
  const scheduleHide = () => { clearTimeout(tipTimer); clearTimeout(hideTimer); hideTimer = setTimeout(hideTip, 80); };
  const tipHost = el => el?.closest?.('[data-f5-tooltip]');

  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const h = tipHost(e.target);
    if (h && h !== tipFor) showTip(h, false);
    else if (h) clearTimeout(hideTimer);
  });
  document.addEventListener('pointerout', e => {
    const h = tipHost(e.target);
    if (h && !h.contains(e.relatedTarget) && !(tip && tip.contains(e.relatedTarget))) scheduleHide();
  });
  document.addEventListener('focusin', e => {
    const h = tipHost(e.target);
    if (h && e.target.matches(':focus-visible')) showTip(h, true);
  });
  document.addEventListener('focusout', e => { if (tipHost(e.target) === tipFor) hideTip(); });
  document.addEventListener('pointerdown', () => { if (tipFor) hideTip(); }, true);

  // Touch has no hover: a long press (450ms) shows the tooltip, lifting the
  // finger hides it after a moment, and the tap that ends a long press does
  // not also activate the control. A normal tap is untouched.
  let pressTimer = 0, pressAt = null, pressShown = false;
  const endPress = () => {
    clearTimeout(pressTimer); pressAt = null;
    if (pressShown) { clearTimeout(hideTimer); hideTimer = setTimeout(hideTip, 1200); }
  };
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    const h = tipHost(e.target);
    pressShown = false;
    if (!h) return;
    pressAt = [e.clientX, e.clientY];
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { pressShown = true; showTip(h, true); }, 450);
  });
  document.addEventListener('pointermove', e => {
    if (pressAt && Math.hypot(e.clientX - pressAt[0], e.clientY - pressAt[1]) > 10) { clearTimeout(pressTimer); pressAt = null; }
  }, { passive: true });
  document.addEventListener('pointerup', endPress);
  document.addEventListener('pointercancel', endPress);
  document.addEventListener('contextmenu', e => { if (pressShown && tipHost(e.target)) e.preventDefault(); });
  document.addEventListener('click', e => {
    if (pressShown && tipHost(e.target)) { e.preventDefault(); e.stopPropagation(); pressShown = false; }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tipFor) hideTip(); });
  addEventListener('scroll', () => { if (tipFor) hideTip(); }, { passive: true, capture: true });

  /* ======================================================================
     5. Accordions
     ====================================================================== */
  const DUR = () => reduced() ? 0 : 280;
  const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

  function animateBody(item, opening) {
    const body = item.querySelector(':scope > .f5-accordion__body');
    item._f5anim?.cancel();
    if (!body || !DUR()) {
      item.open = opening;
      item.classList.remove('is-closing');
      return Promise.resolve();
    }
    if (opening) item.open = true;
    const h = body.scrollHeight;
    const from = opening ? 0 : body.getBoundingClientRect().height;
    item.classList.toggle('is-closing', !opening);
    body.classList.add('is-animating');
    const anim = body.animate([
      { height: from + 'px', opacity: opening ? 0 : 1 },
      { height: (opening ? h : 0) + 'px', opacity: opening ? 1 : 0 },
    ], { duration: DUR(), easing: EASE });
    item._f5anim = anim;
    return anim.finished.then(() => {
      body.classList.remove('is-animating');
      if (!opening) item.open = false;
      item.classList.remove('is-closing');
      item._f5anim = null;
    }, () => { body.classList.remove('is-animating'); });
  }

  function toggleItem(item) {
    const opening = !item.open || item.classList.contains('is-closing');
    if (opening) {
      const name = item.getAttribute('name');
      if (name) {
        // close the open sibling ourselves, animated; drop the name while both
        // are open so the browser doesn't snap the other one shut
        const root = item.closest('.f5-accordion') || document;
        root.querySelectorAll(`details.f5-accordion__item[name="${CSS.escape(name)}"][open]`).forEach(o => { if (o !== item) animateBody(o, false); });
        item.removeAttribute('name');
        animateBody(item, true).then(() => item.setAttribute('name', name));
      } else animateBody(item, true);
    } else animateBody(item, false);
  }

  document.addEventListener('click', e => {
    const head = e.target.closest?.('.f5-accordion__item > summary');
    if (!head) return;
    e.preventDefault();
    toggleItem(head.parentElement);
  });

  /* ======================================================================
     Init
     ====================================================================== */
  function init(root = document) {
    root.querySelectorAll('.f5-popover').forEach(wirePopover);
    root.querySelectorAll('[aria-haspopup="dialog"][aria-controls]').forEach(t => {
      if (popOf(t)?.classList.contains('f5-popover') && !t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
    });
    root.querySelectorAll('.f5-modal--alert').forEach(d => { alertRO?.observe(d); shapeAlert(d); });
    root.querySelectorAll('input[data-f5-confirm]').forEach(checkConfirm);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();

  window.F5Overlay = {
    open: openDialog,
    close: closeDialog,
    openPopover: openPop,
    tooltip: { show: (el) => showTip(el, true), hide: hideTip },
    refresh: init,
  };
})();
