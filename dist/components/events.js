/*! Framework5 v1.0.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
/* Framework5 — events.js: one event API for every component. Optional, like
   framework5.js; load it FIRST so the other scripts can use window.F5:
     <script src="framework5/events.js" defer></script>
     <script src="framework5/framework5.js" defer></script>
     <script src="framework5/toast.js" defer></script>      (and menu.js, table.js …)

   Naming
     Every Framework5 event is a bubbling CustomEvent called "f5:<name>",
     fired on the component's own element, with the payload in event.detail.
     Lifecycle events are shared by everything that opens and closes, so one
     listener covers menus, pickers, popovers, dialogs, drawers, accordions
     and toasts; detail.component says which one it was.

       f5:open             { component, trigger? }
       f5:close            { component, trigger?, returnValue?, reason? }
       f5:select           { component, value, item?, option?, date?, checked? }
                           menu item activated, select option or date picked
       f5:navbar-state     { state: 'is-dirty' | 'is-bulk', on }
       f5:action           { action, component, … }   a button inside a toast
                           or prompt was pressed (toasts; bulk prompts too)
       f5:sort             { column, direction }       tables (table.js)
       f5:selectionchange  { rows, count }              tables (table.js)
       f5:bulkaction       { action, rows }             tables (table.js)
       f5:page             { page }                     pager (navigation.js)
       f5:upload-add       { items }                    upload zone (forms.js)
       f5:upload-remove    { file }                     upload zone (forms.js)

     component is one of: menu, select, datepicker, popover, dialog, drawer,
     accordion, toast.

   API (window.F5)
     F5.on(type, handler)                     listen on document
     F5.on(target, type, handler)             target = element, or a CSS
                                              selector (delegated: fires when
                                              the event comes from inside a match)
       type may skip the prefix: 'select' = 'f5:select'. Several types can be
       space-separated ('open close'). Returns a function that unsubscribes.
     F5.once(…)                               same, fires once
     F5.off(target, type, handler)
     F5.emit(el, type, detail, { cancelable }) → false if a listener called
                                              event.preventDefault()
     F5.announce(text, { assertive })         screen-reader announcement
                                              through a shared live region
     F5.reducedMotion()                       true under prefers-reduced-motion
     F5.ready(fn)                             runs fn once the DOM is parsed
     F5.breakpoints                           { xs, sm, md, lg, xl } in px (tokens.css)
     F5.below('md') / F5.above('md')          true at/below 640px / from 641px
     F5.media('md', 'below' | 'above')        the MediaQueryList, to listen for changes
     F5.credit(false | true)                  hide / show the "Built on Framework5" notice;
                                              F5.credit() → whether it shows
     F5.menu, F5.forms, F5.table, F5.overlay, F5.pager, F5.charts, F5.navbar
                                              the component APIs (window.F5Menu …),
                                              undefined until their script loads

   Bridge
     Component scripts written before this file fire older names. Until each
     one emits through F5.emit itself, this file translates them so pages
     can rely on the names above today:
       f5-menu-select  → f5:select { component: 'menu', value, item, checked }
       f5-select       → f5:select { component: 'select' | 'datepicker', … }
       f5-upload-files → f5:upload-add,  f5-upload-remove → f5:upload-remove
     It also derives f5:open / f5:close for any .f5-menu popover, <dialog>
     and .f5-accordion__item from the platform's own toggle / open state, and
     f5:navbar-state from the navbar's is-dirty / is-bulk classes. A component
     that emits these itself marks its element with data-f5-emits="lifecycle"
     and the bridge leaves it alone.
*/
(() => {
  if (window.F5 && window.F5.emit) return;   // loaded twice

  const PREFIX = 'f5:';
  const norm = t => (t.includes(':') ? t : PREFIX + t);
  const types = t => String(t).trim().split(/\s+/).map(norm);
  const isTarget = x => x && typeof x.addEventListener === 'function';

  /* ---- emit / on / off ------------------------------------------------ */
  function emit(el, type, detail = {}, opts = {}) {
    const target = el || document;
    const ev = new CustomEvent(norm(type), {
      bubbles: true, composed: true, cancelable: !!opts.cancelable, detail,
    });
    return target.dispatchEvent(ev);
  }

  const wrapped = new WeakMap();   // handler -> Map(key -> listener)

  function parse(args) {
    // (type, handler) | (target, type, handler) | (selector, type, handler)
    let [a, b, c, d] = args;
    if (typeof b === 'function') return { target: document, selector: null, type: a, handler: b, opts: c };
    if (typeof a === 'string') return { target: document, selector: a, type: b, handler: c, opts: d };
    return { target: isTarget(a) ? a : document, selector: null, type: b, handler: c, opts: d };
  }

  function on(...args) {
    const { target, selector, type, handler, opts } = parse(args);
    const once = !!(opts && opts.once);
    const offs = types(type).map(t => {
      const listener = e => {
        let ctx = target;
        if (selector) {
          ctx = e.target && e.target.closest ? e.target.closest(selector) : null;
          if (!ctx) return;
        }
        if (once) off(target, t, handler, selector);
        handler.call(ctx, e);
      };
      let m = wrapped.get(handler);
      if (!m) wrapped.set(handler, (m = new Map()));
      m.set(key(target, t, selector), listener);
      target.addEventListener(t, listener);
      return () => off(target, t, handler, selector);
    });
    return () => offs.forEach(f => f());
  }

  const ids = new WeakMap();
  let nextId = 1;
  const idOf = o => { if (!ids.has(o)) ids.set(o, nextId++); return ids.get(o); };
  const key = (target, t, selector) => idOf(target) + '|' + t + '|' + (selector || '');

  function off(a, b, c, selector) {
    const { target, type, handler } = typeof b === 'function'
      ? { target: document, type: a, handler: b }
      : { target: isTarget(a) ? a : document, type: b, handler: c };
    const sel = selector || (typeof a === 'string' && typeof b !== 'function' ? a : null);
    const m = wrapped.get(handler);
    if (!m) return;
    types(type).forEach(t => {
      const k = key(target, t, sel);
      const l = m.get(k);
      if (l) { target.removeEventListener(t, l); m.delete(k); }
    });
  }

  function once(...args) {
    const p = parse(args);
    return on(p.selector || p.target, p.type, p.handler, { ...(p.opts || {}), once: true });
  }

  /* ---- small shared helpers ------------------------------------------- */
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = () => mq.matches;
  const ready = fn => (document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', fn, { once: true })
    : fn());

  // One polite and one assertive live region for the whole page. The text is
  // cleared first, so announcing the same words twice is still read twice.
  const live = {};
  function liveRegion(kind) {
    if (live[kind]?.isConnected) return live[kind];
    const el = document.createElement('div');
    el.className = 'f5-visually-hidden';
    el.setAttribute('aria-live', kind);
    el.setAttribute('aria-atomic', 'true');
    if (kind === 'assertive') el.setAttribute('role', 'alert');
    el.dataset.f5Live = kind;
    document.body.append(el);
    return (live[kind] = el);
  }
  function announce(text, opts = {}) {
    if (!text) return;
    const run = () => {
      const el = liveRegion(opts.assertive ? 'assertive' : 'polite');
      el.textContent = '';
      setTimeout(() => { el.textContent = text; }, 60);
    };
    document.body ? run() : ready(run);
  }

  // Breakpoints come from tokens.css (--f5-bp-*); the numbers here are the
  // fallback when the stylesheet isn't loaded yet.
  const BP = { xs: 420, sm: 480, md: 640, lg: 1024, xl: 1280 };
  function breakpoints() {
    const cs = getComputedStyle(document.documentElement);
    const out = {};
    for (const k of Object.keys(BP)) out[k] = parseFloat(cs.getPropertyValue('--f5-bp-' + k)) || BP[k];
    return out;
  }
  const px = name => (typeof name === 'number' ? name : breakpoints()[name]);
  // below('md') matches widths up to and including 640px; above('md') from 641px.
  const below = name => matchMedia(`(max-width: ${px(name)}px)`).matches;
  const above = name => matchMedia(`(min-width: ${px(name) + 1}px)`).matches;
  const media = (name, dir = 'below') => matchMedia(dir === 'above'
    ? `(min-width: ${px(name) + 1}px)` : `(max-width: ${px(name)}px)`);

  const F5 = window.F5 = Object.assign(window.F5 || {}, {
    version: '1.0.0', emit, on, off, once, announce, reducedMotion, ready,
    below, above, media,
  });
  Object.defineProperty(F5, 'breakpoints', { get: breakpoints, enumerable: true, configurable: true });
  // "Built on Framework5" notice (credit.css): on by default.
  F5.credit = on => {
    if (on === undefined) return document.documentElement.dataset.f5Credit !== 'off';
    if (on) delete document.documentElement.dataset.f5Credit;
    else document.documentElement.dataset.f5Credit = 'off';
    return !!on;
  };
  const apis = { menu: 'F5Menu', forms: 'F5Forms', table: 'F5Table', overlay: 'F5Overlay',
                 pager: 'F5Pager', charts: 'F5Charts', navbar: 'F5Navbar' };
  for (const [k, g] of Object.entries(apis)) {
    if (!Object.getOwnPropertyDescriptor(F5, k)) {
      Object.defineProperty(F5, k, { get: () => window[g], enumerable: true, configurable: true });
    }
  }

  /* ---- bridge: older event names -------------------------------------- */
  const componentOf = el => {
    if (!el || !el.matches) return null;
    if (el.matches('.f5-toast')) return 'toast';
    if (el.matches('.f5-popover')) return 'popover';
    if (el.matches('.f5-combo')) return 'select';
    if (el.matches('.f5-datepicker')) return 'datepicker';
    if (el.matches('.f5-menu')) return 'menu';
    if (el.matches('.f5-drawer')) return 'drawer';
    if (el.matches('dialog, .f5-modal')) return 'dialog';
    if (el.matches('details.f5-accordion__item, .f5-accordion details')) return 'accordion';
    return null;
  };
  const triggerOf = el => (el.id
    ? document.querySelector(`[aria-controls="${CSS.escape(el.id)}"], [popovertarget="${CSS.escape(el.id)}"], [data-f5-open="${CSS.escape(el.id)}"]`)
    : null);
  const itemValue = item => item && (item.dataset.value || item.value ||
    (item.querySelector('.f5-menu__label') || item).textContent.trim());

  const legacy = {
    'f5-menu-select': e => ['select', { component: 'menu', value: itemValue(e.detail?.item), ...e.detail }],
    'f5-select': e => ['select', { component: componentOf(e.target) || 'select', ...e.detail }],
    'f5-upload-files': e => ['upload-add', { ...e.detail }],
    'f5-upload-remove': e => ['upload-remove', { ...e.detail }],
  };
  for (const [name, map] of Object.entries(legacy)) {
    document.addEventListener(name, e => {
      const [type, detail] = map(e);
      emit(e.target, type, { ...detail, legacyEvent: name });
    });
  }

  /* ---- bridge: open / close lifecycle --------------------------------- */
  const state = new WeakMap();   // element -> true (open) / false
  const selfEmits = el => el.closest?.('[data-f5-emits~="lifecycle"]');

  function lifecycle(el, open) {
    const component = componentOf(el);
    if (!component || component === 'toast' || selfEmits(el)) return;
    if ((state.get(el) ?? false) === open) return;
    state.set(el, open);
    const detail = { component, trigger: triggerOf(el) };
    if (!open && el.tagName === 'DIALOG') detail.returnValue = el.returnValue;
    emit(el, open ? 'open' : 'close', detail);
  }

  // Popovers (menus, pickers, popovers) and <details> fire "toggle"; newer
  // browsers fire it for <dialog> too. It does not bubble, so listen in capture.
  document.addEventListener('toggle', e => {
    const el = e.target;
    const open = e.newState ? e.newState === 'open'
      : el.open ?? el.matches?.(':popover-open');
    lifecycle(el, !!open);
  }, true);

  // <dialog> in browsers without a dialog toggle event, plus the navbar states.
  const NAV_STATES = ['is-dirty', 'is-bulk'];
  const navState = new WeakMap();
  function watchNavbar(nav) {
    if ((nav.dataset.f5Emits || '').includes('navbar-state')) return;   // framework5.js emits itself
    const prev = navState.get(nav) || {};
    const next = {};
    for (const s of NAV_STATES) {
      next[s] = nav.classList.contains(s);
      if (!!prev[s] !== next[s] && (s in prev || next[s])) emit(nav, 'navbar-state', { state: s, on: next[s] });
    }
    navState.set(nav, next);
  }

  ready(() => {
    document.querySelectorAll('dialog[open], details[open]').forEach(el => state.set(el, true));
    document.querySelectorAll('.f5-navbar').forEach(watchNavbar);
    new MutationObserver(records => {
      for (const r of records) {
        const el = r.target;
        if (r.attributeName === 'open' && el.tagName === 'DIALOG') lifecycle(el, el.open);
        else if (r.attributeName === 'class' && el.classList.contains('f5-navbar')) watchNavbar(el);
      }
    }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open', 'class'] });
  });
})();
