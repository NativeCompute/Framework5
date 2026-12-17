/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
/* ---- events.js ---- */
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
    version: '0.1.0', emit, on, off, once, announce, reducedMotion, ready,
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

/* ---- shape.js ---- */
/* Framework5 — shape.js: carved shapes in browsers without CSS shape().
   Load it early (after events.js, before the others); it does nothing in
   browsers that support clip-path: shape() (Baseline since February 2026).

   Every carved outline in the CSS is written twice in one rule:
     --f5-shape: shape(...);                                (kept as text)
     clip-path: var(--f5-shape-before, var(--f5-shape));    (::before)
     clip-path: var(--f5-shape-after,  var(--f5-shape));    (::after)
     clip-path: var(--f5-shape);                            (the element)
   A browser that doesn't know shape() still keeps the custom property as
   text. This script reads it, works out the element's size, turns the
   outline into the equivalent SVG path() (supported everywhere), and sets
   it back: on the element itself, or as --f5-shape-before/-after for its
   pseudo-elements. It runs again when an element resizes, changes class or
   style, or a slider moves.

   Testing hook: <html data-f5-shape-polyfill> forces it on in any browser.
   API: window.F5Shape.refresh(root?), F5Shape.toPath(shapeText, w, h). */
(() => {
  'use strict';
  const root = document.documentElement;
  const PROBE = 'shape(from 0 0, hline to 1px, arc to 0 0 of 1px cw, close)';
  const forced = () => root.hasAttribute('data-f5-shape-polyfill');
  const native = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('clip-path', PROBE);

  /* ---- a tiny calc() evaluator: numbers, px, %, + - * /, parentheses ---- */
  function evaluate(text, size) {
    const src = String(text).replace(/\b(calc|min|max|clamp)\(/g, m => m === 'calc(' ? '(' : m);
    let i = 0;
    const ws = () => { while (/\s/.test(src[i])) i++; };
    function primary() {
      ws();
      if (src[i] === '(') { i++; const v = sum(); ws(); i++; return v; }
      const fn = /^(min|max|clamp)\(/.exec(src.slice(i));
      if (fn) {
        i += fn[0].length; const args = [sum()];
        ws(); while (src[i] === ',') { i++; args.push(sum()); ws(); }
        i++;
        if (fn[1] === 'min') return Math.min(...args);
        if (fn[1] === 'max') return Math.max(...args);
        return Math.min(Math.max(args[1], args[0]), args[2]);
      }
      if (src[i] === '-' || src[i] === '+') { const s = src[i++] === '-' ? -1 : 1; return s * primary(); }
      const m = /^(\d*\.?\d+(?:e[+-]?\d+)?)(px|%)?/i.exec(src.slice(i));
      if (!m) throw new Error('F5Shape: cannot read "' + src.slice(i, i + 20) + '"');
      i += m[0].length;
      const n = parseFloat(m[1]);
      return m[2] === '%' ? n * size / 100 : n;
    }
    function product() {
      let v = primary();
      for (;;) { ws(); const c = src[i]; if (c !== '*' && c !== '/') return v; i++; const r = primary(); v = c === '*' ? v * r : v / r; }
    }
    function sum() {
      let v = product();
      for (;;) {
        ws(); const c = src[i];
        // a sign only counts as an operator when it has whitespace after it (CSS rule)
        if ((c !== '+' && c !== '-') || !/\s/.test(src[i + 1] || '')) return v;
        i++; const r = product(); v = c === '+' ? v + r : v - r;
      }
    }
    return sum();
  }

  /* split on top-level separators (commas or whitespace) */
  function split(text, sep) {
    const out = []; let depth = 0, cur = '';
    for (const c of text) {
      if (c === '(') depth++; else if (c === ')') depth--;
      if (depth === 0 && (sep === ',' ? c === ',' : /\s/.test(c))) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  const fmt = n => +n.toFixed(3);

  /* shape(<fill-rule>? from X Y, <command>, ...) -> path(<fill-rule>, "M ...") */
  function toPath(text, w, h) {
    const m = /^\s*shape\(([\s\S]*)\)\s*$/.exec(text);
    if (!m) return null;
    const parts = split(m[1], ',');
    let first = split(parts.shift(), ' ');
    let rule = '';
    if (first[0] === 'evenodd' || first[0] === 'nonzero') rule = first.shift();
    if (first[0] !== 'from') return null;
    const X = v => fmt(evaluate(v, w)), Y = v => fmt(evaluate(v, h));
    let d = `M ${X(first[1])} ${Y(first[2])}`;
    for (const part of parts) {
      const t = split(part, ' ');
      const [cmd, how] = t;
      if (how !== 'to' && cmd !== 'close') return null;   // only absolute ("to") commands are used
      if (cmd === 'close') d += ' Z';
      else if (cmd === 'move') d += ` M ${X(t[2])} ${Y(t[3])}`;
      else if (cmd === 'line') d += ` L ${X(t[2])} ${Y(t[3])}`;
      else if (cmd === 'hline') d += ` H ${X(t[2])}`;
      else if (cmd === 'vline') d += ` V ${Y(t[2])}`;
      else if (cmd === 'arc') {
        // arc to X Y of R [R2] [cw|ccw] [large|small] [rotate A]
        const x = X(t[2]), y = Y(t[3]);
        let k = 5; const rx = fmt(evaluate(t[k++], w));
        let ry = rx;
        if (t[k] && !/^(cw|ccw|large|small|rotate)$/.test(t[k])) ry = fmt(evaluate(t[k++], h));
        let sweep = 0, large = 0, rot = 0;
        for (; k < t.length; k++) {
          if (t[k] === 'cw') sweep = 1; else if (t[k] === 'ccw') sweep = 0;
          else if (t[k] === 'large') large = 1; else if (t[k] === 'small') large = 0;
          else if (t[k] === 'rotate') rot = parseFloat(t[++k]);
        }
        d += ` A ${rx} ${ry} ${rot} ${large} ${sweep} ${x} ${y}`;
      } else return null;
    }
    return `path(${rule ? rule + ', ' : ''}"${d}")`;
  }

  /* ---- applying it ---- */
  const KINDS = [['', null], ['before', '::before'], ['after', '::after']];
  const seen = new Set();
  let ro = null;

  function sizeOf(cs, el) {
    let w = parseFloat(cs.width), h = parseFloat(cs.height);
    if (!(w >= 0) || !(h >= 0) || !/px$/.test(cs.width) || !/px$/.test(cs.height)) {
      // some engines give "auto" for a pseudo-element: use the host's box,
      // unrounded (offsetWidth rounds, which shifts the far edges)
      const r = el.getBoundingClientRect();
      return [r.width, r.height];
    }
    if (cs.boxSizing !== 'border-box') {   // shape() percentages refer to the border box
      const add = (a, b) => (parseFloat(cs[a]) || 0) + (parseFloat(cs[b]) || 0);
      w += add('paddingLeft', 'paddingRight') + add('borderLeftWidth', 'borderRightWidth');
      h += add('paddingTop', 'paddingBottom') + add('borderTopWidth', 'borderBottomWidth');
    }
    return [w, h];
  }

  function apply(el) {
    const host = getComputedStyle(el).getPropertyValue('--f5-shape').trim();
    const parent = el.parentElement ? getComputedStyle(el.parentElement).getPropertyValue('--f5-shape').trim() : '';
    const paths = KINDS.map(([kind, pseudo]) => {
      const cs = pseudo ? getComputedStyle(el, pseudo) : getComputedStyle(el);
      const own = cs.getPropertyValue('--f5-shape').trim();
      // a pseudo-element inherits its host's --f5-shape: only count its own
      if (!own || (pseudo ? own === host || cs.content === 'none' : own === parent)) return null;
      try { const [w, h] = sizeOf(cs, el); return toPath(own, w, h); } catch (e) { return null; }
    });
    const any = paths.some(Boolean);
    if (!any && !seen.has(el)) return;   // never carved: leave its style alone
    KINDS.forEach(([kind], i) => {
      const name = kind ? `--f5-shape-${kind}` : 'clip-path';
      // 'initial' makes var(--f5-shape-before, …) skip a value inherited from a carved ancestor
      const value = paths[i] || (kind ? 'initial' : '');
      if (el.style.getPropertyValue(name) !== value) {
        if (value) el.style.setProperty(name, value); else el.style.removeProperty(name);
      }
    });
    if (any && !seen.has(el)) { seen.add(el); ro && ro.observe(el); }
    if (!any && seen.has(el)) { seen.delete(el); ro && ro.unobserve(el); }
  }

  /* Which elements to look at: the selectors of every rule that declares
     --f5-shape (read from the style sheets), plus the built-in list for
     style sheets the page can't read (another origin). */
  const BUILT_IN = ['.f5-loader', '.f5-errorstate', '.f5-errorstate__icon', '.f5-alert', '.f5-slider',
    '.f5-slider__fill', '.f5-file', '.f5-quote', '.f5-accordion__item', '.f5-pager', '.f5-btn',
    '.f5-navbar', '.f5-toast', '.f5-announce', '.f5-crumbs', '.f5-pullquote', '.f5-cite', '.f5-video'];
  let selectors = null;
  function collect(rules, out) {
    for (const r of rules) {
      if (r.cssRules) collect(r.cssRules, out);
      if (r.style && r.selectorText && r.style.getPropertyValue('--f5-shape')) {
        for (const s of split(r.selectorText, ',')) out.add(s.replace(/::?(before|after)\s*$/, '').trim() || '*');
      }
    }
  }
  function findSelectors() {
    const out = new Set(BUILT_IN);
    for (const sheet of document.styleSheets) {
      try { collect(sheet.cssRules, out); } catch (e) { /* another origin: the built-in list covers it */ }
    }
    return [...out];
  }

  function refresh(scope = document) {
    if (!selectors) selectors = findSelectors();
    const els = new Set();
    for (const s of selectors) {
      try {
        if (scope.matches && scope.matches(s)) els.add(scope);
        scope.querySelectorAll(s).forEach(e => els.add(e));
      } catch (e) { /* a selector this browser can't parse */ }
    }
    for (const el of seen) if (!el.isConnected) { seen.delete(el); ro && ro.unobserve(el); }
    els.forEach(apply);
  }

  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; refresh(); });
  }

  function start() {
    if (native && !forced()) return;
    root.setAttribute('data-f5-shape-polyfill', '');
    if ('ResizeObserver' in window) ro = new ResizeObserver(schedule);
    refresh();
    new MutationObserver(schedule).observe(root, {
      subtree: true, childList: true, attributes: true,
      attributeFilter: ['class', 'style', 'open', 'hidden', 'dir', 'aria-expanded', 'aria-selected', 'aria-busy'],
    });
    addEventListener('input', schedule, true);
    addEventListener('resize', schedule);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  }

  window.F5Shape = { refresh: (r) => { if (root.hasAttribute('data-f5-shape-polyfill')) refresh(r); }, toPath, active: () => !native || forced() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* ---- framework5.js ---- */
/* Framework5 — optional progressive enhancement. Everything works without it.
   What it adds:
   1. Tabs: [role="tablist"] with .f5-tab[role="tab"] switches panels
      (aria-selected, hidden, roving tabindex, arrow/Home/End keys).
   2. Dialogs: any element with data-f5-open="dialogId" calls showModal() on a
      <dialog class="f5-modal">; data-f5-close closes the nearest dialog.
   3. Unsaved-changes guard: <nav class="f5-navbar" data-f5-guard="formId">.
      While the form differs from its saved values, the navbar morphs into its
      .f5-navbar__prompt (save / discard). Reset (discard) or submit (save)
      morphs it back. [data-f5-unsaved-count] shows how many fields changed.
      Submitting treats the current values as saved; call
      event.preventDefault() in your own submit handler if you save via fetch.
   4. window.F5Navbar.setState(nav, 'is-dirty' | 'is-bulk', on): morph the
      navbar into / out of a prompt (table.js uses it for bulk selection).
*/
(() => {
  const tabsOf = list => [...list.querySelectorAll('[role="tab"]')];

  function select(tab, focus) {
    const list = tab.closest('[role="tablist"]');
    tabsOf(list).forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }

  document.addEventListener('click', e => {
    const tab = e.target.closest('[role="tablist"] [role="tab"]');
    if (tab) select(tab, false);

    const opener = e.target.closest('[data-f5-open]');
    if (opener) {
      const d = document.getElementById(opener.dataset.f5Open);
      if (d && window.F5Overlay) window.F5Overlay.open(d); else d?.showModal?.();
    }

    const closer = e.target.closest('[data-f5-close]');
    if (closer) closer.closest('dialog')?.close();
  });

  document.addEventListener('keydown', e => {
    const tab = e.target.closest?.('[role="tablist"] [role="tab"]');
    if (!tab) return;
    const tabs = tabsOf(tab.closest('[role="tablist"]'));
    const i = tabs.indexOf(tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(tabs[(next + tabs.length) % tabs.length], true);
  });

  /* ---- 3. navbar <-> unsaved-changes prompt ---------------------------- */
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function changedCount(form) {
    let n = 0;
    for (const el of form.elements) {
      if (!el.name && !el.id) continue;
      if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked !== el.defaultChecked) n++; }
      else if (el.tagName === 'SELECT') { if ([...el.options].some(o => o.selected !== o.defaultSelected)) n++; }
      else if ('defaultValue' in el && el.type !== 'submit' && el.type !== 'reset' && el.type !== 'button') {
        if (el.value !== el.defaultValue) n++;
      }
    }
    return n;
  }

  function commit(form) {
    for (const el of form.elements) {
      if (el.type === 'checkbox' || el.type === 'radio') el.defaultChecked = el.checked;
      else if (el.tagName === 'SELECT') [...el.options].forEach(o => { o.defaultSelected = o.selected; });
      else if ('defaultValue' in el) el.defaultValue = el.value;
    }
  }

  /* The navbar can turn into one of its prompts: the unsaved-changes prompt
     (.is-dirty) or the bulk-selection prompt (.is-bulk, from table.js).
     Unsaved changes win when both apply. setNavState toggles one state and
     morphs the shell's width between the old and the new content. */
  const promptFor = nav => nav.classList.contains('is-dirty')
    ? nav.querySelector(':scope > .f5-navbar__prompt:not(.f5-navbar__prompt--bulk)')
    : nav.classList.contains('is-bulk') ? nav.querySelector(':scope > .f5-navbar__prompt--bulk') : null;

  function setNavState(nav, cls, on) {
    if (nav.classList.contains(cls) === on) return;
    const before = promptFor(nav);
    const apply = () => {
      nav.classList.toggle(cls, on);
      nav.dataset.f5Emits = 'navbar-state';   // events.js bridge: we report it ourselves
      const detail = { state: cls, on };
      if (window.F5 && window.F5.emit) window.F5.emit(nav, 'navbar-state', detail);
      else nav.dispatchEvent(new CustomEvent('f5:navbar-state', { bubbles: true, composed: true, detail }));
      const shown = promptFor(nav);
      nav.classList.toggle('is-returning', !shown && !!before);
      nav.querySelectorAll(':scope > .f5-navbar__prompt').forEach(p => { p.inert = p !== shown; });
      nav.querySelectorAll(':scope > .f5-navbar__item, :scope > .f5-navbar__sep').forEach(i => { i.inert = !!shown; });
    };
    if (reduced() || before === null && !on) { apply(); return; }
    // Morph the shell's width from the old content to the new content.
    const from = nav.getBoundingClientRect().width;
    apply();
    if (promptFor(nav) === before) return;   // e.g. selection changed under the save prompt
    nav.style.width = '';
    const to = nav.getBoundingClientRect().width;
    nav.classList.add('is-morphing');
    nav.style.width = from + 'px';
    nav.getBoundingClientRect();           // commit the start width
    nav.style.width = to + 'px';
    const done = e => {
      if (e && e.propertyName !== 'width') return;
      nav.style.width = '';
      nav.classList.remove('is-morphing');
      nav.removeEventListener('transitionend', done);
    };
    nav.addEventListener('transitionend', done);
    setTimeout(done, 600);                 // in case transitionend never fires
  }
  const setDirty = (nav, dirty) => setNavState(nav, 'is-dirty', dirty);
  window.F5Navbar = { setState: setNavState };

  document.querySelectorAll('.f5-navbar[data-f5-guard]').forEach(nav => {
    const form = document.getElementById(nav.dataset.f5Guard);
    if (!form) return;
    nav.querySelectorAll(':scope > .f5-navbar__prompt').forEach(p => { p.inert = true; });
    const counters = document.querySelectorAll('[data-f5-unsaved-count]');
    const update = () => {
      const n = changedCount(form);
      counters.forEach(c => { c.textContent = n; });
      nav.querySelectorAll('[data-f5-plural]').forEach(el => { el.hidden = n === 1; });
      setDirty(nav, n > 0);
    };
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('reset', () => setTimeout(update));
    form.addEventListener('submit', () => { commit(form); setTimeout(update); });
    addEventListener('beforeunload', e => { if (nav.classList.contains('is-dirty')) e.preventDefault(); });
  });
})();

/* Error states: a title-only error whose title fits the compact pill gets
   .f5-errorstate--compact, so a short word never sits on a wide, empty pill. */
(() => {
  const fit = el => {
    if (el.classList.contains('f5-errorstate--wide') || el.querySelector('.f5-errorstate__text, .f5-errorstate__actions')) return;
    const title = el.querySelector('.f5-errorstate__title');
    if (!title) return;
    el.classList.remove('f5-errorstate--compact');
    const w = parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 1;
    const room = (el.classList.contains('f5-errorstate--warning') ? 140 : 132) * w - 24 * w;
    const r = document.createRange(); r.selectNodeContents(title);
    if (r.getBoundingClientRect().width <= room) el.classList.add('f5-errorstate--compact');
  };
  const run = () => document.querySelectorAll('.f5-errorstate').forEach(fit);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  if (document.fonts) document.fonts.ready.then(run);
})();

/* Scroll fades: a strip that scrolls sideways (.f5-tabs, .f5-table-wrap,
   .f5-segmented, .f5-figure__body, [data-f5-scroll-fade]) fades out on the side that has more,
   so a cut-off tab or column reads as "scroll for more", not as a bug.
   Sets .is-more-start / .is-more-end; the fade itself is CSS (components.css).
   The selected tab is scrolled into view. */
(() => {
  const SEL = '.f5-tabs, .f5-table-wrap, .f5-segmented, .f5-figure__body, [data-f5-scroll-fade]';
  const seen = new WeakSet();
  const paint = el => {
    const max = el.scrollWidth - el.clientWidth;
    const x = Math.abs(el.scrollLeft);
    el.classList.toggle('is-more-start', max > 1 && x > 1);
    el.classList.toggle('is-more-end', max > 1 && x < max - 1);
  };
  const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => paint(e.target))) : null;
  const watch = el => {
    if (seen.has(el)) { paint(el); return; }
    seen.add(el);
    el.addEventListener('scroll', () => paint(el), { passive: true });
    ro?.observe(el);
    const cur = el.querySelector('[aria-selected="true"], [aria-current="page"], [aria-pressed="true"]');
    if (cur && el.scrollWidth > el.clientWidth) {
      const r = cur.getBoundingClientRect(), b = el.getBoundingClientRect();
      if (r.right > b.right || r.left < b.left) el.scrollLeft += r.left - b.left - (b.width - r.width) / 2;
    }
    paint(el);
  };
  const run = () => document.querySelectorAll(SEL).forEach(watch);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  if (document.fonts) document.fonts.ready.then(run);
  window.F5ScrollFade = { refresh: (root = document) => root.querySelectorAll(SEL).forEach(watch) };
})();

/* One-line alerts: an .f5-alert no taller than its icon circle gets
   .is-line, so states.css draws it as a carved pill instead of a box with
   the circle in its corner. Rechecked whenever an alert resizes (its text
   can wrap to a second line on a narrow screen). */
(() => {
  const seen = new WeakSet();
  const check = el => {
    const icon = el.querySelector(':scope > .f5-alert__icon');
    if (!icon) return;
    el.classList.toggle('is-line', el.getBoundingClientRect().height <= icon.getBoundingClientRect().height + 1);
  };
  const ro = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => check(e.target))) : null;
  const watch = el => { if (!seen.has(el)) { seen.add(el); ro?.observe(el); } check(el); };
  const run = (root = document) => root.querySelectorAll('.f5-alert').forEach(watch);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => run()); else run();
  if (document.fonts) document.fonts.ready.then(() => run());
  window.F5Alert = { refresh: run };
})();

/* On-screen keyboard: while a field has focus and the keyboard takes the
   bottom of the screen, <html> gets .f5-keyboard and the floating navbar
   steps aside (components.css), so it never sits on top of the field being
   typed in. It comes back when the keyboard closes. */
(() => {
  const vv = window.visualViewport;
  if (!vv) return;
  const editable = el => el && (el.isContentEditable || (el.matches?.('input, textarea, select') &&
    !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/.test(el.type)));
  const update = () => {
    const open = editable(document.activeElement) && innerHeight - vv.height * vv.scale > 120;
    document.documentElement.classList.toggle('f5-keyboard', !!open);
  };
  vv.addEventListener('resize', update);
  document.addEventListener('focusin', () => setTimeout(update, 50));
  document.addEventListener('focusout', () => setTimeout(update, 50));
})();

/* ---- menu.js ---- */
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

/* ---- forms.js ---- */
/* Framework5 — advanced form controls. Optional, like framework5.js.
   Load after menu.js (the popups melt out of their field with menu.js):
     <script src="framework5/menu.js" defer></script>
     <script src="framework5/forms.js" defer></script>

   Searchable select
     <button type="button" class="f5-picker" aria-haspopup="listbox" aria-controls="tz-pop" aria-labelledby="tz-label tz-value">
       <span class="f5-icon" aria-hidden="true">public</span>
       <span class="f5-picker__value" id="tz-value">Eastern Time</span>
       <span class="f5-icon f5-menu-chevron" aria-hidden="true">expand_more</span>
     </button>
     <div class="f5-menu f5-combo" id="tz-pop" popover="manual">
       <input name="tz" value="America/New_York" hidden>
       <div class="f5-menu__list">
         <div class="f5-combo__search"><span class="f5-icon" aria-hidden="true">search</span>
           <input class="f5-combo__input" type="search" role="combobox" aria-label="Search time zones" placeholder="Search"></div>
         <div class="f5-combo__listbox" role="listbox" aria-label="Time zones">
           <div class="f5-option" role="option" data-value="America/New_York" aria-selected="true">
             <span class="f5-menu__label">Eastern Time</span><span class="f5-menu__hint">UTC−05:00</span>
             <span class="f5-icon f5-menu__check" aria-hidden="true">check</span></div>
           …
         </div>
       </div>
     </div>
     Options can sit in .f5-combo__group (role="group", heading .f5-menu__heading).
     Search matches the label, the hint and data-keywords, ignoring case and accents.
     Keys: on the field, Enter/Space/ArrowDown open (typing a letter opens with
     it typed); in the search, ArrowUp/Down move, Enter picks, Escape closes.

   Date picker
     <button type="button" class="f5-picker" aria-haspopup="dialog" aria-controls="due-pop">
       <span class="f5-icon" aria-hidden="true">calendar_month</span>
       <span class="f5-picker__value" data-placeholder="Pick a date"></span>
       <span class="f5-icon f5-menu-chevron" aria-hidden="true">expand_more</span>
     </button>
     <div class="f5-menu f5-datepicker" id="due-pop" popover="manual" aria-label="Choose a due date"
          data-f5-week-start="1" data-f5-min="2026-01-01" data-f5-max="2027-12-31">
       <input name="due" value="2026-12-18" hidden>
     </div>
     The calendar is built here. Keys: arrows move a day / week, Home/End go
     to the week's start/end, PageUp/PageDown a month (with Shift a year),
     Enter/Space pick, Escape closes; Tab stays inside. The title opens a
     year grid, then a month grid.

   Both write the chosen value into the hidden input (value / ISO date) and
   fire input + change on it, so forms, the navbar's unsaved-changes guard
   and form reset all work. The trigger's .f5-picker__value (or
   .f5-btn__label) shows the chosen label.

   Slider: see forms.css. Optional data-f5-suffix / data-f5-prefix on
   .f5-slider format the value (also the input's aria-valuetext);
   data-f5-ticks draws a mark for every step (up to 20).

   File upload
     <div class="f5-upload" data-f5-max-size="10MB">
       <label class="f5-upload__zone">
         <input class="f5-upload__input" type="file" name="files" multiple accept=".pdf,image/*">
         <span class="f5-upload__icon"><span class="f5-icon">upload</span></span>
         <span class="f5-upload__title">Drop files here</span>
         <span class="f5-upload__hint">PDF or images, up to 10 MB each</span>
         <span class="f5-btn"><span class="f5-btn__icon"><span class="f5-icon">add</span></span><span class="f5-btn__label">Choose files</span></span>
       </label>
       <ul class="f5-upload__files" aria-label="Files"></ul>
     </div>
     Files that don't match accept / data-f5-max-size get an error row that
     says how to fix it. Fires "f5:upload-add" on .f5-upload with
     detail { items: [{ file, el, progress(pct), done(), error(msg) }] };
     call those to drive each row while you upload. data-f5-simulate fakes
     progress (demos only). The file input always holds the kept files.
*/
(() => {
  // Framework5 events go through window.F5.emit (events.js) when it is loaded.
  const emit = (el, t, d, o) => (window.F5 && window.F5.emit ? window.F5.emit(el, t, d, o)
    : el.dispatchEvent(new CustomEvent('f5:' + t, { bubbles: true, composed: true, cancelable: !!(o && o.cancelable), detail: d })));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const M = () => window.F5Menu;
  const fold = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fire = el => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const popOf = t => document.getElementById(t.getAttribute('aria-controls'));
  const valueEl = root => root.querySelector('.f5-picker__value') || root.querySelector('.f5-btn__label');
  // show a label on the trigger, and on its copy in the melted bump while it closes
  function setTriggerLabel(trigger, pop, text) {
    const v = valueEl(trigger); if (v) v.textContent = text;
    const g = pop.querySelector(':scope > .f5-menu__ghost'); const gv = g && valueEl(g); if (gv) gv.textContent = text;
  }
  const isOpen = pop => pop.classList.contains('is-open') && !pop.classList.contains('is-closing');

  /* ======================================================================
     Searchable select
     ====================================================================== */
  const combos = new WeakMap();
  function combo(pop) {
    if (combos.has(pop)) return combos.get(pop);
    const list = pop.querySelector('.f5-menu__list');
    const input = pop.querySelector('.f5-combo__input');
    const box = pop.querySelector('[role="listbox"]');
    const hidden = pop.querySelector(':scope > input[hidden], :scope > input[type="hidden"]');
    let empty = pop.querySelector('.f5-combo__empty');
    if (!empty) {
      empty = document.createElement('p'); empty.className = 'f5-combo__empty'; empty.hidden = true;
      empty.innerHTML = '<span class="f5-icon" aria-hidden="true">search_off</span><span>No matches</span>';
      box.after(empty);
    }
    let live = pop.querySelector('.f5-combo__live');
    if (!live) { live = document.createElement('p'); live.className = 'f5-combo__live f5-visually-hidden'; live.setAttribute('aria-live', 'polite'); pop.append(live); }
    const opts = [...box.querySelectorAll('[role="option"]')];
    opts.forEach((o, i) => {
      if (!o.id) o.id = (pop.id || 'f5-combo') + '-opt-' + i;
      const lab = o.querySelector('.f5-menu__label') || o;
      o._label = lab.textContent.trim();
      o._labelEl = lab;
      o._hay = fold([o._label, o.querySelector('.f5-menu__hint')?.textContent, o.dataset.keywords].join(' '));
      if (!o.hasAttribute('aria-selected')) o.setAttribute('aria-selected', 'false');
    });
    input.setAttribute('aria-controls', box.id || (box.id = (pop.id || 'f5-combo') + '-listbox'));
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'true');
    input.autocomplete = 'off';
    const st = { pop, list, input, box, hidden, empty, live, opts, active: null, trigger: null };
    combos.set(pop, st);
    return st;
  }
  const visible = st => st.opts.filter(o => !o.hidden && o.getAttribute('aria-disabled') !== 'true');
  function setActive(st, o, scroll) {
    st.opts.forEach(x => x.classList.toggle('is-active', x === o));
    st.active = o || null;
    if (o) { st.input.setAttribute('aria-activedescendant', o.id); if (scroll) o.scrollIntoView({ block: 'nearest' }); }
    else st.input.removeAttribute('aria-activedescendant');
  }
  function filter(st, q) {
    const f = fold(q.trim());
    st.opts.forEach(o => {
      const hit = !f || o._hay.includes(f);
      o.hidden = !hit;
      // bold the matched part of the label
      const i = f ? fold(o._label).indexOf(f) : -1;
      if (i >= 0) {
        const t = o._label; o._labelEl.replaceChildren(t.slice(0, i), Object.assign(document.createElement('mark'), { textContent: t.slice(i, i + f.length) }), t.slice(i + f.length));
      } else o._labelEl.textContent = o._label;
    });
    st.box.querySelectorAll('.f5-combo__group').forEach(g => { g.hidden = !g.querySelector('[role="option"]:not([hidden])'); });
    const vis = visible(st);
    st.empty.hidden = vis.length > 0;
    st.box.hidden = vis.length === 0;
    const sel = vis.find(o => o.getAttribute('aria-selected') === 'true');
    setActive(st, f ? vis[0] : (sel || vis[0]), true);
    clearTimeout(st.liveT);
    // menu.js re-fits the open panel on resize: the outline hugs the shorter list
    if (isOpen(st.pop)) dispatchEvent(new Event('resize'));
    st.liveT = setTimeout(() => { st.live.textContent = f ? (vis.length ? `${vis.length} result${vis.length === 1 ? '' : 's'}` : 'No matches') : ''; }, 350);
  }
  function openCombo(trigger, seed = '') {
    const pop = popOf(trigger); if (!pop || !M()) return;
    const st = combo(pop); st.trigger = trigger;
    st.list.style.minWidth = ''; st.list.style.minHeight = '';
    st.input.value = ''; filter(st, '');
    pop.classList.remove('is-kb');
    M().open(trigger, 'first');
    // keep the panel's width while filtering; the height hugs the results when
    // it opens downward. Opened upward, it keeps its height too, so it can't
    // flip below the field mid-search.
    st.list.style.minWidth = st.list.getBoundingClientRect().width + 'px';
    if (pop.classList.contains('f5-menu--up')) st.list.style.minHeight = st.list.getBoundingClientRect().height + 'px';
    st.input.focus({ preventScroll: true });
    if (st.active) st.active.scrollIntoView({ block: 'center' });
    if (seed) { st.input.value = seed; filter(st, seed); }
  }
  function choose(st, o) {
    if (!o || o.getAttribute('aria-disabled') === 'true') return;
    st.opts.forEach(x => x.setAttribute('aria-selected', String(x === o)));
    const value = o.dataset.value ?? o._label;
    if (st.hidden && st.hidden.value !== value) { st.hidden.value = value; fire(st.hidden); }
    setTriggerLabel(st.trigger, st.pop, o.dataset.short || o._label);
    emit(st.pop, 'select', { component: 'select', value, option: o });
    M().close();
  }
  function syncCombo(pop) {        // after a form reset: show the input's value
    const st = combo(pop); if (!st.hidden) return;
    const o = st.opts.find(x => (x.dataset.value ?? x._label) === st.hidden.value);
    st.opts.forEach(x => x.setAttribute('aria-selected', String(x === o)));
    const t = document.querySelector(`[aria-controls="${pop.id}"]`);
    if (o && t) { const v = valueEl(t); if (v) v.textContent = o.dataset.short || o._label; }
  }

  /* ======================================================================
     Date picker
     ====================================================================== */
  const cals = new WeakMap();
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const same = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const addMonths = (d, n) => { const t = new Date(d.getFullYear(), d.getMonth() + n, 1); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last)); };
  const btn = (cls, html, attrs = {}) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; for (const k in attrs) b.setAttribute(k, attrs[k]); return b; };

  function cal(pop) {
    if (cals.has(pop)) return cals.get(pop);
    const locale = pop.dataset.f5Locale || document.documentElement.lang || undefined;
    const hidden = pop.querySelector(':scope > input[hidden], :scope > input[type="hidden"]');
    const list = document.createElement('div');
    list.className = 'f5-menu__list f5-cal';
    list.setAttribute('role', 'dialog');
    list.setAttribute('aria-modal', 'true');
    list.setAttribute('aria-label', pop.getAttribute('aria-label') || 'Choose a date');
    pop.removeAttribute('aria-label');
    const head = document.createElement('div'); head.className = 'f5-cal__head';
    const title = btn('f5-cal__title', '<span aria-live="polite"></span><span class="f5-icon" aria-hidden="true">expand_more</span>');
    const prev = btn('f5-cal__nav', '<span class="f5-icon" aria-hidden="true">chevron_left</span>');
    const next = btn('f5-cal__nav', '<span class="f5-icon" aria-hidden="true">chevron_right</span>');
    head.append(title, prev, next);
    const views = document.createElement('div'); views.className = 'f5-cal__views';
    const grid = document.createElement('table'); grid.className = 'f5-cal__grid'; grid.setAttribute('role', 'grid');
    const years = document.createElement('div'); years.className = 'f5-cal__cells'; years.dataset.cols = '4'; years.setAttribute('role', 'group');
    const months = document.createElement('div'); months.className = 'f5-cal__cells'; months.dataset.cols = '3'; months.setAttribute('role', 'group');
    views.append(grid, years, months);
    list.append(head, views);
    pop.append(list);
    const st = {
      pop, list, hidden, title, prev, next, grid, years, months, locale,
      view: 'days', cursor: null, trigger: null,
      fmtLong: new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      fmtShow: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }),
      fmtMonthYear: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }),
      fmtMonth: new Intl.DateTimeFormat(locale, { month: 'short' }),
      fmtMonthLong: new Intl.DateTimeFormat(locale, { month: 'long' }),
      fmtWd: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
      fmtWdLong: new Intl.DateTimeFormat(locale, { weekday: 'long' }),
    };
    title.addEventListener('click', () => setView(st, st.view === 'days' ? 'years' : st.view === 'years' ? 'days' : 'years', true));
    prev.addEventListener('click', () => step(st, -1));
    next.addEventListener('click', () => step(st, 1));
    list.addEventListener('click', e => {
      const d = e.target.closest('.f5-cal__day'); if (d && !d.disabled) return pick(st, parse(d.dataset.date));
      const c = e.target.closest('.f5-cal__cell'); if (!c || c.disabled) return;
      if (c.dataset.year) { st.cursor = clamp(st, addMonths(st.cursor, (+c.dataset.year - st.cursor.getFullYear()) * 12)); setView(st, 'months', true); }
      else { st.cursor = clamp(st, addMonths(st.cursor, +c.dataset.month - st.cursor.getMonth())); setView(st, 'days', true); }
    });
    list.addEventListener('keydown', e => calKey(st, e));
    cals.set(pop, st);
    return st;
  }
  const bounds = st => ({ min: parse(st.pop.dataset.f5Min), max: parse(st.pop.dataset.f5Max) });
  function clamp(st, d) { const { min, max } = bounds(st); if (min && d < min) return min; if (max && d > max) return max; return d; }
  const out = (st, d) => { const { min, max } = bounds(st); return (min && d < min) || (max && d > max); };
  const weekStart = st => { const w = parseInt(st.pop.dataset.f5WeekStart ?? '1', 10); return Number.isFinite(w) ? w : 1; };

  function render(st) {
    const c = st.cursor, today = new Date(), sel = parse(st.hidden?.value);
    const label = st.title.firstElementChild;
    const { min, max } = bounds(st);
    if (st.view === 'days') {
      label.textContent = st.fmtMonthYear.format(c);
      st.title.setAttribute('aria-label', `${st.fmtMonthYear.format(c)}, choose year`);
      st.prev.setAttribute('aria-label', 'Previous month'); st.next.setAttribute('aria-label', 'Next month');
      st.prev.disabled = !!(min && new Date(c.getFullYear(), c.getMonth(), 0) < min);
      st.next.disabled = !!(max && new Date(c.getFullYear(), c.getMonth() + 1, 1) > max);
      const ws = weekStart(st);
      const first = new Date(c.getFullYear(), c.getMonth(), 1);
      const start = addDays(first, -((first.getDay() - ws + 7) % 7));
      const headRow = document.createElement('tr'); headRow.setAttribute('role', 'row');
      for (let i = 0; i < 7; i++) {
        const d = addDays(start, i), th = document.createElement('th');
        th.setAttribute('role', 'columnheader'); th.scope = 'col';
        th.abbr = st.fmtWdLong.format(d); th.textContent = st.fmtWd.format(d).slice(0, 2);
        headRow.append(th);
      }
      const thead = document.createElement('thead'); thead.append(headRow);
      const tbody = document.createElement('tbody');
      for (let r = 0; r < 6; r++) {
        const tr = document.createElement('tr'); tr.setAttribute('role', 'row');
        for (let i = 0; i < 7; i++) {
          const d = addDays(start, r * 7 + i), td = document.createElement('td');
          td.setAttribute('role', 'gridcell');
          const b = btn('f5-cal__day', String(d.getDate()), { 'data-date': iso(d), 'aria-label': st.fmtLong.format(d), tabindex: same(d, c) ? '0' : '-1' });
          if (d.getMonth() !== c.getMonth()) b.classList.add('is-outside');
          if (same(d, today)) b.setAttribute('aria-current', 'date');
          b.setAttribute('aria-pressed', String(!!same(d, sel)));
          if (same(d, sel)) td.setAttribute('aria-selected', 'true');
          if (out(st, d)) b.disabled = true;
          td.append(b); tr.append(td);
        }
        tbody.append(tr);
      }
      st.grid.replaceChildren(thead, tbody);
    } else if (st.view === 'years') {
      const y0 = c.getFullYear() - ((c.getFullYear() % 12) + 12) % 12;
      label.textContent = `${y0} – ${y0 + 11}`;
      st.title.setAttribute('aria-label', `Years ${y0} to ${y0 + 11}, back to days`);
      st.prev.setAttribute('aria-label', 'Previous 12 years'); st.next.setAttribute('aria-label', 'Next 12 years');
      st.prev.disabled = !!(min && y0 - 1 < min.getFullYear());
      st.next.disabled = !!(max && y0 + 12 > max.getFullYear());
      st.years.replaceChildren(...Array.from({ length: 12 }, (_, i) => {
        const y = y0 + i;
        const b = btn('f5-cal__cell', String(y), { 'data-year': y, tabindex: y === c.getFullYear() ? '0' : '-1', 'aria-pressed': String(!!sel && sel.getFullYear() === y) });
        if (y === today.getFullYear()) b.classList.add('is-current');
        if ((min && y < min.getFullYear()) || (max && y > max.getFullYear())) b.disabled = true;
        return b;
      }));
    } else {
      label.textContent = String(c.getFullYear());
      st.title.setAttribute('aria-label', `${c.getFullYear()}, choose year`);
      st.prev.setAttribute('aria-label', 'Previous year'); st.next.setAttribute('aria-label', 'Next year');
      st.prev.disabled = !!(min && c.getFullYear() - 1 < min.getFullYear());
      st.next.disabled = !!(max && c.getFullYear() + 1 > max.getFullYear());
      st.months.replaceChildren(...Array.from({ length: 12 }, (_, m) => {
        const d = new Date(c.getFullYear(), m, 1);
        const b = btn('f5-cal__cell', st.fmtMonth.format(d), { 'data-month': m, 'aria-label': st.fmtMonthLong.format(d) + ' ' + c.getFullYear(), tabindex: m === c.getMonth() ? '0' : '-1', 'aria-pressed': String(!!sel && sel.getFullYear() === c.getFullYear() && sel.getMonth() === m) });
        if (m === today.getMonth() && c.getFullYear() === today.getFullYear()) b.classList.add('is-current');
        if ((min && new Date(c.getFullYear(), m + 1, 0) < min) || (max && d > max)) b.disabled = true;
        return b;
      }));
    }
    st.list.dataset.view = st.view;
    [['days', st.grid], ['years', st.years], ['months', st.months]].forEach(([v, el]) => { el.inert = v !== st.view; el.setAttribute('aria-hidden', String(v !== st.view)); });
  }
  const focusCursor = st => st.list.querySelector('.f5-cal__views > :not([inert]) [tabindex="0"]')?.focus({ preventScroll: true });
  function setView(st, v, focus) { st.view = v; render(st); if (focus) focusCursor(st); }
  function step(st, dir) {
    const c = st.cursor;
    st.cursor = clamp(st, st.view === 'days' ? addMonths(c, dir) : st.view === 'months' ? addMonths(c, 12 * dir) : addMonths(c, 144 * dir));
    render(st);
  }
  function move(st, d) {
    st.cursor = clamp(st, d); render(st); focusCursor(st);
  }
  function calKey(st, e) {
    // our keys stay here; Escape goes on to menu.js, which closes and refocuses the field
    if (e.key === 'Escape') return;
    e.stopPropagation();
    if (e.key === 'Tab') {               // focus stays in the dialog
      const f = [...st.list.querySelectorAll('button:not(:disabled)')].filter(b => !b.closest('[inert]') && b.tabIndex >= 0);
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      return;
    }
    const cell = e.target.closest('.f5-cal__day, .f5-cal__cell');
    if (!cell) return;
    const c = st.cursor, k = e.key;
    if (st.view === 'days') {
      const ws = weekStart(st), dow = (c.getDay() - ws + 7) % 7;
      const map = {
        ArrowLeft: () => addDays(c, -1), ArrowRight: () => addDays(c, 1), ArrowUp: () => addDays(c, -7), ArrowDown: () => addDays(c, 7),
        Home: () => addDays(c, -dow), End: () => addDays(c, 6 - dow),
        PageUp: () => addMonths(c, e.shiftKey ? -12 : -1), PageDown: () => addMonths(c, e.shiftKey ? 12 : 1),
      };
      if (map[k]) { e.preventDefault(); move(st, map[k]()); }
      return;
    }
    const cols = st.view === 'years' ? 4 : 3;
    const unit = st.view === 'years' ? 12 : 1;          // months to move per cell
    const map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols, PageUp: -12, PageDown: 12 };
    if (map[k] != null) { e.preventDefault(); move(st, addMonths(c, map[k] * unit)); }
  }
  function openCal(trigger) {
    const pop = popOf(trigger); if (!pop || !M()) return;
    const st = cal(pop); st.trigger = trigger;
    const sel = parse(st.hidden?.value);
    st.cursor = clamp(st, sel || new Date());
    st.view = 'days'; st.grid.style.width = ''; render(st);
    M().open(trigger, 'first');
    // a field wider than the calendar: the day pills stretch to fill the panel
    // (circles at the natural size, pills of the same radius when wider)
    const cs = getComputedStyle(st.list);
    st.grid.style.width = (st.list.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 4) + 'px';
    focusCursor(st);
  }
  function pick(st, d) {
    if (!d || out(st, d)) return;
    const v = iso(d);
    if (st.hidden && st.hidden.value !== v) { st.hidden.value = v; fire(st.hidden); }
    st.cursor = d; render(st);
    setTriggerLabel(st.trigger, st.pop, st.fmtShow.format(d));
    emit(st.pop, 'select', { component: 'datepicker', value: v, date: d });
    M().close();
  }
  function syncCal(pop) {
    const st = cal(pop); const d = parse(st.hidden?.value);
    const t = document.querySelector(`[aria-controls="${pop.id}"]`); const v = t && valueEl(t);
    if (v) v.textContent = d ? st.fmtShow.format(d) : '';
  }

  /* ---- triggers -------------------------------------------------------- */
  const triggerOf = el => {
    const t = el?.closest?.('[aria-haspopup="listbox"][aria-controls], [aria-haspopup="dialog"][aria-controls]');
    if (!t || t.closest('.f5-menu__ghost')) return null;
    const pop = popOf(t);
    return pop && (pop.classList.contains('f5-combo') || pop.classList.contains('f5-datepicker')) ? t : null;
  };
  const openFor = (t, seed) => popOf(t).classList.contains('f5-combo') ? openCombo(t, seed) : openCal(t);

  document.addEventListener('click', e => {
    const t = triggerOf(e.target);
    if (t) { if (!t.disabled) openFor(t); return; }
    // options
    const o = e.target.closest?.('.f5-combo [role="option"]');
    if (o) { const st = combos.get(o.closest('.f5-combo')); if (st) choose(st, o); }
  });
  document.addEventListener('keydown', e => {
    const t = triggerOf(e.target);
    if (t && !isOpen(popOf(t))) {
      const isCombo = popOf(t).classList.contains('f5-combo');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openFor(t); }
      else if (isCombo && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openCombo(t, e.key); }
    }
  }, true);
  document.addEventListener('pointermove', e => {
    const o = e.target.closest?.('.f5-combo [role="option"]');
    if (!o || e.pointerType === 'touch') return;
    const pop = o.closest('.f5-combo'), st = combos.get(pop);
    if (st && st.active !== o && !o.hidden) { pop.classList.remove('is-kb'); setActive(st, o, false); }
  });
  // keys inside the search: ours stay here; Escape and Tab go on to menu.js
  document.addEventListener('keydown', e => {
    const input = e.target.closest?.('.f5-combo__input'); if (!input) return;
    const pop = input.closest('.f5-combo'), st = combos.get(pop); if (!st) return;
    if (e.key === 'Escape' || e.key === 'Tab') return;
    e.stopPropagation();
    const vis = visible(st), i = vis.indexOf(st.active);
    const go = n => { e.preventDefault(); pop.classList.add('is-kb'); setActive(st, vis[Math.max(0, Math.min(n, vis.length - 1))], true); };
    switch (e.key) {
      case 'ArrowDown': return go(i < 0 ? 0 : i + 1);
      case 'ArrowUp': return go(i < 0 ? vis.length - 1 : i - 1);
      case 'PageDown': return go(i + 5);
      case 'PageUp': return go(i - 5);
      case 'Enter': e.preventDefault(); return choose(st, st.active);
    }
  }, true);
  document.addEventListener('input', e => {
    const input = e.target.closest?.('.f5-combo__input'); if (!input) return;
    const st = combos.get(input.closest('.f5-combo')); if (st) filter(st, input.value);
  });

  /* ======================================================================
     Slider
     ====================================================================== */
  function slider(root) {
    const input = root.querySelector('.f5-slider__input'); if (!input || root._f5) return;
    root._f5 = true;
    const outEl = root.querySelector('.f5-slider__value');
    const num = (v, d) => (v === '' || v == null || isNaN(+v)) ? d : +v;
    const fmt = v => (root.dataset.f5Prefix || '') + v + (root.dataset.f5Suffix || '');
    if ('f5Ticks' in root.dataset) {
      const min = num(input.min, 0), max = num(input.max, 100), stp = num(input.step, 1) || 1, n = Math.round((max - min) / stp);
      if (n > 0 && n <= 20) for (let i = 0; i <= n; i++) {
        const s = document.createElement('span'); s.className = 'f5-slider__tick'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--k', i / n);
        root.insertBefore(s, root.querySelector('.f5-slider__fill'));
      }
    }
    const update = () => {
      const min = num(input.min, 0), max = num(input.max, 100), v = +input.value;
      const k = max > min ? (v - min) / (max - min) : 0;
      root.style.setProperty('--v', k.toFixed(5));
      if (outEl) outEl.textContent = fmt(input.value);
      if (root.dataset.f5Suffix || root.dataset.f5Prefix) input.setAttribute('aria-valuetext', fmt(input.value));
      // no carved body until the fill is long enough to hold one; fade it in over 8px
      const W = root.clientWidth, h = root.clientHeight;
      const fx = parseFloat(getComputedStyle(root).getPropertyValue('--f5-carve-fx')) || 1.0425;
      const fade = px => Math.min(Math.max((px - (fx - .5) * h) / 8, 0), 1).toFixed(3);
      root.style.setProperty('--fill-o', fade(k * (W - h)));
      root.style.setProperty('--rest-o', fade((1 - k) * (W - h)));
      // marks under the fill, the thumb or its empty ring are hidden
      const ring = h * (parseFloat(getComputedStyle(root).getPropertyValue('--f5-carve-rn')) || .59) + 2;
      root.querySelectorAll('.f5-slider__tick').forEach(t => {
        const kk = +t.style.getPropertyValue('--k');
        t.classList.toggle('is-covered', kk <= k || (kk - k) * (W - h) < ring);
      });
    };
    input.addEventListener('input', update);
    input.form?.addEventListener('reset', () => setTimeout(update));
    new ResizeObserver(update).observe(root);
    update();
  }

  /* ======================================================================
     File upload
     ====================================================================== */
  const SIZE = { b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3 };
  const parseSize = s => { const m = /^\s*([\d.]+)\s*(b|kb|mb|gb)?\s*$/i.exec(s || ''); return m ? +m[1] * SIZE[(m[2] || 'b').toLowerCase()] : Infinity; };
  const human = n => n < 1024 ? `${n} B` : n < 1024 ** 2 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 ** 2).toFixed(n < 10 * 1024 ** 2 ? 1 : 0)} MB`;
  const iconFor = f => /^image\//.test(f.type) ? 'image' : /pdf$/.test(f.type) ? 'picture_as_pdf' : /^video\//.test(f.type) ? 'movie' : /^audio\//.test(f.type) ? 'music_note' : /zip|compressed/.test(f.type) ? 'folder_zip' : /sheet|csv|excel/.test(f.type) ? 'table_chart' : 'description';
  function accepts(accept, f) {
    if (!accept) return true;
    return accept.split(',').map(s => s.trim().toLowerCase()).some(a =>
      a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a);
  }
  // ".pdf,.csv,image/*" -> "PDF, CSV or images"
  function kinds(accept) {
    const k = [...new Set(accept.split(',').map(a => a.trim().toLowerCase()).filter(Boolean).map(a =>
      a.endsWith('/*') ? a.slice(0, -2) + 's' : a.startsWith('.') ? a.slice(1).toUpperCase() : (a.split('/')[1] || a).replace('jpeg', 'jpg').toUpperCase()))];
    return k.length > 1 ? k.slice(0, -1).join(', ') + ' or ' + k[k.length - 1] : k[0] || 'another file';
  }
  function upload(root) {
    if (root._f5) return; root._f5 = true;
    const zone = root.querySelector('.f5-upload__zone');
    const input = root.querySelector('.f5-upload__input');
    const listEl = root.querySelector('.f5-upload__files');
    const max = parseSize(root.dataset.f5MaxSize);
    let kept = [];                                     // files that passed and are kept in the input
    let live = root.querySelector('.f5-upload__live');
    if (!live) { live = document.createElement('p'); live.className = 'f5-upload__live f5-visually-hidden'; live.setAttribute('aria-live', 'polite'); root.append(live); }
    const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 50); };
    const syncInput = () => {
      try { const dt = new DataTransfer(); kept.forEach(f => dt.items.add(f)); input.files = dt.files; } catch {}
    };
    function row(file, err) {
      if (!listEl) return null;
      const li = document.createElement('li');
      li.className = 'f5-file is-entering';
      li.dataset.state = err ? 'error' : 'uploading';
      const icon = document.createElement('span'); icon.className = 'f5-file__icon'; icon.setAttribute('aria-hidden', 'true');
      if (!err && /^image\//.test(file.type)) { const img = new Image(); img.alt = ''; img.src = URL.createObjectURL(file); img.onload = () => URL.revokeObjectURL(img.src); icon.append(img); }
      else icon.innerHTML = `<span class="f5-icon">${err ? 'error' : iconFor(file)}</span>`;
      const body = document.createElement('span'); body.className = 'f5-file__body';
      const name = document.createElement('span'); name.className = 'f5-file__name'; name.textContent = file.name;
      const meta = document.createElement('span'); meta.className = 'f5-file__meta';
      body.append(name, meta);
      const prog = document.createElement('progress'); prog.className = 'f5-visually-hidden'; prog.max = 100; prog.value = 0; prog.setAttribute('aria-label', `Uploading ${file.name}`);
      const rm = btn('f5-file__remove', '<span class="f5-icon" aria-hidden="true">close</span>', { 'aria-label': `Remove ${file.name}` });
      li.append(icon, body, prog, rm);
      li.addEventListener('animationend', () => li.classList.remove('is-entering'), { once: true });
      const item = {
        file, el: li,
        progress(p) { if (li.dataset.state !== 'uploading') return; p = Math.max(0, Math.min(100, p)); li.style.setProperty('--progress', p + '%'); prog.value = p; meta.textContent = `${human(file.size)} · ${Math.round(p)}%`; },
        done() { li.dataset.state = 'done'; li.style.setProperty('--progress', '0%'); prog.remove(); meta.innerHTML = `<span class="f5-icon" aria-hidden="true">check_circle</span>`; meta.append(`${human(file.size)} · Uploaded`); say(`${file.name} uploaded`); },
        error(msg) { li.dataset.state = 'error'; li.style.setProperty('--progress', '0%'); prog.remove(); icon.innerHTML = '<span class="f5-icon">error</span>'; meta.textContent = msg; say(`${file.name}: ${msg}`); },
      };
      rm.addEventListener('click', () => {
        const next = li.nextElementSibling || li.previousElementSibling;
        kept = kept.filter(f => f !== file); syncInput(); fire(input);
        li.remove(); say(`${file.name} removed`);
        (next?.querySelector('.f5-file__remove') || input).focus();
        emit(root, 'upload-remove', { file });
      });
      if (err) item.error(err); else item.progress(0);
      return item;
    }
    function add(files) {
      files = [...files]; if (!files.length) return;
      if (!input.multiple) { files = files.slice(0, 1); kept = []; if (listEl) listEl.replaceChildren(); }
      const items = [];
      for (const f of files) {
        let err = null;
        if (!accepts(input.accept, f)) err = `Can't use this type. Choose ${kinds(input.accept)}`;
        else if (f.size > max) err = `Too large (${human(f.size)}). Choose one up to ${human(max)}`;
        if (!err) kept.push(f);
        const it = row(f, err);
        if (it) listEl.append(it.el);
        if (!err) items.push(it || { file: f, el: null, progress() {}, done() {}, error() {} });
      }
      syncInput();
      if (items.length) {
        emit(root, 'upload-add', { items });
        if ('f5Simulate' in root.dataset) items.forEach(simulate);
      }
    }
    function simulate(it) {
      if (reduced()) { it.progress(100); setTimeout(() => it.done(), 300); return; }
      let p = 0;
      const tick = () => { p += 6 + Math.random() * 16; if (p >= 100) { it.progress(100); setTimeout(() => it.done(), 250); } else { it.progress(p); setTimeout(tick, 220); } };
      setTimeout(tick, 200);
    }
    input.addEventListener('change', e => { if (e.isTrusted) add(input.files); });
    // drag and drop
    let depth = 0;
    const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
    zone.addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); depth++; zone.classList.add('is-dragover'); });
    zone.addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    zone.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; zone.classList.remove('is-dragover'); } });
    zone.addEventListener('drop', e => { e.preventDefault(); depth = 0; zone.classList.remove('is-dragover'); add(e.dataTransfer.files); fire(input); });
    input.form?.addEventListener('reset', () => { kept = []; listEl?.replaceChildren(); });
    root.F5Upload = { add };
  }

  /* ---- init ------------------------------------------------------------ */
  function init(rootEl = document) {
    rootEl.querySelectorAll('.f5-slider').forEach(slider);
    rootEl.querySelectorAll('.f5-upload').forEach(upload);
    rootEl.querySelectorAll('.f5-combo').forEach(pop => { combo(pop); syncCombo(pop); });
    rootEl.querySelectorAll('.f5-datepicker').forEach(pop => { cal(pop); syncCal(pop); });
    rootEl.querySelectorAll('[aria-haspopup="listbox"][aria-controls], [aria-haspopup="dialog"][aria-controls]').forEach(t => {
      if (triggerOf(t) && !t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', 'false');
    });
  }
  // a form reset puts the hidden inputs back: show their values again
  document.addEventListener('reset', e => setTimeout(() => {
    document.querySelectorAll('.f5-combo, .f5-datepicker').forEach(p => {
      const h = p.querySelector(':scope > input[hidden]'); if (h?.form === e.target) (p.classList.contains('f5-combo') ? syncCombo : syncCal)(p);
    });
  }), true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
  window.F5Forms = { init, openSelect: openCombo, openDate: openCal };
})();

/* ---- overlays.js ---- */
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

/* ---- table.js ---- */
/* Framework5 — table.js: sortable columns and selectable rows for .f5-table.
   Load after framework5.js: <script src="framework5/table.js" defer></script>

   Sorting
     <th scope="col" data-f5-sort>Client</th>          text (natural order: "INV-9" < "INV-10")
     <th scope="col" data-f5-sort="number">Amount</th>  "$1,280.00", "12 %", "—" (blank sorts last)
     <th scope="col" data-f5-sort="date">Due</th>       anything Date.parse reads
     A cell's data-sort="…" overrides its text. aria-sort="ascending|descending"
     in the markup sorts on load. First click sorts ascending (data-f5-sort-first="descending"
     to flip), the next click reverses. Blank values always sort last. Rows glide to
     their new place (FLIP); reduced motion skips the glide.

   Selecting
     <table class="f5-table f5-table--select" id="t">  with a first column of
     <th class="f5-table__select"><input type="checkbox" class="f5-check" aria-label="Select all rows"></th>
     <td class="f5-table__select"><input type="checkbox" class="f5-check" aria-label="Select Northwind"></td>
     Click a row (outside links/buttons) or its checkbox to toggle it; Shift+click selects a
     range; Escape clears. The header checkbox selects all / none and goes indeterminate
     for some. While rows are selected, the navbar morphs into the
     .f5-navbar__prompt--bulk[data-f5-bulk-for="t"] (see table.css).

   Events (on the table)
     f5:selectionchange  detail { rows, count }
     f5:bulkaction       detail { action, rows }     from [data-f5-bulk-action="…"] buttons
     f5:sort             detail { column, direction }

   API: window.F5Table.selected(table) → rows, .clear(table), .sort(th, direction),
        .refresh(table) (after you add/remove rows yourself; removals are noticed anyway).
*/
(() => {
  // Framework5 events go through window.F5.emit (events.js) when it is loaded.
  const emit = (el, t, d, o) => (window.F5 && window.F5.emit ? window.F5.emit(el, t, d, o)
    : el.dispatchEvent(new CustomEvent('f5:' + t, { bubbles: true, composed: true, cancelable: !!(o && o.cancelable), detail: d })));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [contenteditable], [tabindex]:not([tabindex="-1"])';

  /* ---------------------------------------------------------------- sort */
  const cellValue = (row, i) => {
    const cell = row.cells[i];
    if (!cell) return '';
    return (cell.dataset.sort ?? cell.textContent).trim();
  };
  const parse = {
    text: v => (v === '' || v === '—' || v === '-') ? null : v,
    number: v => {
      const n = parseFloat(v.replace(/[^0-9.\-]/g, ''));
      return Number.isFinite(n) ? n : null;
    },
    date: v => { const t = Date.parse(v); return Number.isFinite(t) ? t : null; },
  };

  function enhanceHeader(th) {
    if (th.querySelector('.f5-table__sort')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'f5-table__sort';
    while (th.firstChild) btn.append(th.firstChild);
    const icon = document.createElement('span');
    icon.className = 'f5-table__sort-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<span class="f5-icon">unfold_more</span>';
    btn.append(icon);
    th.append(btn);
  }

  function paintHeader(th) {
    const icon = th.querySelector('.f5-table__sort-icon .f5-icon');
    if (icon) icon.textContent = th.hasAttribute('aria-sort') ? 'arrow_upward' : 'unfold_more';
  }

  function sort(th, direction, animate = true) {
    const table = th.closest('table');
    const body = table.tBodies[0];
    if (!body) return;
    const col = th.cellIndex;
    const type = parse[th.dataset.f5Sort] ? th.dataset.f5Sort : 'text';
    const rows = [...body.rows];
    const before = animate && !reduced() ? new Map(rows.map(r => [r, r.getBoundingClientRect().top])) : null;

    const dir = direction === 'descending' ? -1 : 1;
    const keyed = rows.map((r, i) => ({ r, i, v: parse[type](cellValue(r, col)) }));
    keyed.sort((a, b) => {
      if (a.v === null || b.v === null) return (a.v === null) - (b.v === null) || a.i - b.i;   // blanks last
      const c = type === 'text' ? collator.compare(a.v, b.v) : a.v - b.v;
      return c * dir || a.i - b.i;                                                          // stable
    });
    body.append(...keyed.map(k => k.r));

    table.querySelectorAll('thead th[data-f5-sort]').forEach(h => {
      if (h === th) h.setAttribute('aria-sort', direction); else h.removeAttribute('aria-sort');
      paintHeader(h);
    });

    if (before) {
      for (const r of rows) {
        const dy = before.get(r) - r.getBoundingClientRect().top;
        if (Math.abs(dy) < 1) continue;
        r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
          { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    emit(table, 'sort', { column: th, direction });
  }

  /* -------------------------------------------------------------- select */
  const state = new WeakMap();   // table → { anchor }
  const rowBox = r => r.querySelector(':scope > .f5-table__select input[type="checkbox"]');
  const allBox = t => t.querySelector('thead .f5-table__select input[type="checkbox"]');
  const bodyRows = t => [...(t.tBodies[0]?.rows ?? [])].filter(r => rowBox(r) && !rowBox(r).disabled && !r.hidden);
  const selected = t => bodyRows(t).filter(r => rowBox(r).checked);
  const prompts = t => t.id ? [...document.querySelectorAll(`.f5-navbar__prompt--bulk[data-f5-bulk-for="${CSS.escape(t.id)}"]`)] : [];

  function refresh(table) {
    const rows = bodyRows(table);
    let n = 0;
    for (const r of rows) {
      const on = rowBox(r).checked;
      r.classList.toggle('is-selected', on);
      if (on) n++;
    }
    const all = allBox(table);
    if (all) {
      all.checked = n > 0 && n === rows.length;
      all.indeterminate = n > 0 && n < rows.length;
    }
    for (const p of prompts(table)) {
      p.querySelectorAll('[data-f5-selected-count]').forEach(c => { if (n) c.textContent = n; });
      const nav = p.closest('.f5-navbar');
      const wasOn = nav?.classList.contains('is-bulk');
      if (nav && window.F5Navbar) window.F5Navbar.setState(nav, 'is-bulk', n > 0);
      else if (nav) nav.classList.toggle('is-bulk', n > 0);
      // the prompt is going away under the keyboard: hand focus back to the table
      if (wasOn && !n && p.contains(document.activeElement)) (all ?? (rows[0] && rowBox(rows[0])))?.focus();
    }
    const prev = state.get(table)?.count;
    state.set(table, { ...state.get(table), count: n });
    if (prev !== n || n) emit(table, 'selectionchange', { rows: selected(table), count: n });
  }

  function setRows(table, rows, on) {
    for (const r of rows) rowBox(r).checked = on;
    refresh(table);
  }

  function clear(table) { setRows(table, bodyRows(table), false); }

  function toggleRow(table, row, shift, value) {
    const st = state.get(table) ?? {};
    const box = rowBox(row);
    const on = value ?? !box.checked;
    if (shift && st.anchor && st.anchor.isConnected && st.anchor !== row) {
      const rows = bodyRows(table);
      const [a, b] = [rows.indexOf(st.anchor), rows.indexOf(row)].sort((x, y) => x - y);
      if (a > -1) { setRows(table, rows.slice(a, b + 1), on); return; }
    }
    st.anchor = row;
    state.set(table, st);
    box.checked = on;
    refresh(table);
  }

  function hideColumns(table) {
    const head = table.tHead?.rows[0];
    if (!head) return;
    [...head.cells].forEach((th, i) => {
      const at = th.dataset.f5Hide;
      if (!at) return;
      for (const row of table.rows) { const c = row.cells[i]; if (c && c !== th && c.dataset.f5Hide !== at) c.dataset.f5Hide = at; }
    });
  }

  function initTable(table) {
    if (table.dataset.f5TableReady) return;
    table.dataset.f5TableReady = '';

    // phones: a header with data-f5-hide="md|sm|xs" hides its whole column at
    // that breakpoint and below (table.css); copy it onto the column's cells
    hideColumns(table);
    if (table.tBodies[0]) new MutationObserver(() => hideColumns(table)).observe(table.tBodies[0], { childList: true });

    // sorting
    const headers = [...table.querySelectorAll('thead th[data-f5-sort]')];
    headers.forEach(th => { enhanceHeader(th); paintHeader(th); });
    const initial = headers.find(th => th.getAttribute('aria-sort') === 'ascending' || th.getAttribute('aria-sort') === 'descending');
    if (initial) sort(initial, initial.getAttribute('aria-sort'), false);
    table.addEventListener('click', e => {
      const btn = e.target.closest('.f5-table__sort');
      if (!btn || !table.contains(btn)) return;
      const th = btn.closest('th');
      const cur = th.getAttribute('aria-sort');
      const first = th.dataset.f5SortFirst === 'descending' ? 'descending' : 'ascending';
      const next = cur === 'ascending' ? 'descending' : cur === 'descending' ? 'ascending' : first;
      sort(th, next);
    });

    // selecting
    if (!table.classList.contains('f5-table--select')) return;
    table.classList.add('is-enhanced');
    state.set(table, { anchor: null, count: 0 });

    table.addEventListener('click', e => {
      const row = e.target.closest('tbody tr');
      if (!row || !table.contains(row) || !rowBox(row)) return;
      const box = rowBox(row);
      if (e.target === box) {
        // native toggle already happened; handle shift-range from here
        toggleRow(table, row, e.shiftKey, box.checked);
        return;
      }
      if (e.target.closest(INTERACTIVE)) return;
      if (getSelection()?.toString()) return;          // let people copy text out of a row
      toggleRow(table, row, e.shiftKey);
    });
    // keyboard (Space) toggles arrive as change without click in some browsers
    table.addEventListener('change', e => {
      const box = e.target;
      if (box === allBox(table)) { setRows(table, bodyRows(table), box.checked); return; }
      if (box.closest?.('tbody .f5-table__select')) refresh(table);
    });
    // Shift+click shouldn't also select the text between the rows
    table.addEventListener('mousedown', e => { if (e.shiftKey && e.target.closest('tbody tr')) e.preventDefault(); });

    const onEscape = e => { if (e.key === 'Escape' && selected(table).length) { e.preventDefault(); clear(table); } };
    table.addEventListener('keydown', onEscape);

    for (const p of prompts(table)) {
      p.addEventListener('keydown', onEscape);
      p.addEventListener('click', e => {
        if (e.target.closest('[data-f5-bulk-clear]')) { clear(table); return; }
        const act = e.target.closest('[data-f5-bulk-action]');
        if (act) emit(table, 'bulkaction', { action: act.dataset.f5BulkAction, rows: selected(table) });
      });
    }

    // rows removed or added by the page: keep counts and the prompt honest
    if (table.tBodies[0]) new MutationObserver(() => refresh(table)).observe(table.tBodies[0], { childList: true });
    refresh(table);
  }

  const run = () => document.querySelectorAll('table.f5-table').forEach(initTable);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();

  window.F5Table = {
    init: initTable,
    selected,
    clear,
    refresh,
    sort: (th, direction = 'ascending') => sort(th, direction),
  };
})();

/* ---- navigation.js ---- */
/* Framework5 — pagination builder (optional; hand-written markup works too).
   <nav class="f5-pager" aria-label="Pagination" data-f5-pager
        data-page="3" data-pages="12" data-href="?page={n}"></nav>
   Builds prev / numbers / next and the "Page 3 of 12" status.
   Window: first, last, current ±1; a gap of one page is shown as that page
   rather than "…". Without data-href the pager uses buttons and fires
   "f5:page" ({detail: {page}}) and re-renders itself; call
   F5Pager.render(nav, {page, pages}) to drive it from your own code.
*/
(() => {
  // Framework5 events go through window.F5.emit (events.js) when it is loaded.
  const emit = (el, t, d, o) => (window.F5 && window.F5.emit ? window.F5.emit(el, t, d, o)
    : el.dispatchEvent(new CustomEvent('f5:' + t, { bubbles: true, composed: true, cancelable: !!(o && o.cancelable), detail: d })));
  function pagesFor(page, pages) {
    const keep = new Set([1, pages, page - 1, page, page + 1]);
    const out = [];
    let last = 0;
    for (let n = 1; n <= pages; n++) {
      if (!keep.has(n)) continue;
      if (n - last === 2) out.push(n - 1);
      else if (n - last > 2) out.push(0);   // 0 = gap
      out.push(n);
      last = n;
    }
    return out;
  }

  function el(tag, attrs = {}, html) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    if (html != null) e.innerHTML = html;
    return e;
  }

  function render(nav, opts = {}) {
    const pages = Math.max(1, +(opts.pages ?? nav.dataset.pages ?? 1));
    const page = Math.min(pages, Math.max(1, +(opts.page ?? nav.dataset.page ?? 1)));
    const href = opts.href ?? nav.dataset.href;
    nav.dataset.page = page;
    nav.dataset.pages = pages;
    if (!nav.hasAttribute('aria-label')) nav.setAttribute('aria-label', 'Pagination');

    const link = (n, cls, extra = {}) => href
      ? el('a', { class: cls, href: href.replace('{n}', n), ...extra })
      : el('button', { class: cls, type: 'button', 'data-page': n, ...extra });

    const step = (dir) => {
      const n = dir === 'prev' ? page - 1 : page + 1;
      const label = dir === 'prev' ? 'Previous page' : 'Next page';
      const icon = `<span class="f5-icon" aria-hidden="true">chevron_${dir === 'prev' ? 'left' : 'right'}</span>`;
      const off = n < 1 || n > pages;
      const e = off
        ? el('span', { class: 'f5-pager__step', 'aria-disabled': 'true', 'aria-label': label, role: 'link' }, icon)
        : link(n, 'f5-pager__step', { rel: dir, 'aria-label': label });
      if (!off) e.innerHTML = icon;
      return e;
    };

    const list = el('ol', { class: 'f5-pager__pages' });
    for (const n of pagesFor(page, pages)) {
      const li = el('li');
      if (n === 0) li.append(el('span', { class: 'f5-pager__gap', 'aria-hidden': 'true' }, '…'));
      else {
        const a = link(n, 'f5-pager__page', { 'aria-label': `Page ${n}`, 'aria-current': n === page ? 'page' : null });
        a.textContent = n;
        li.append(a);
      }
      list.append(li);
    }
    const status = el('span', { class: 'f5-pager__status', 'aria-hidden': 'true' },
      `Page <strong>${page}</strong> of ${pages}`);
    nav.replaceChildren(step('prev'), list, status, step('next'));
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-f5-pager] button[data-page]');
    if (!b) return;
    const nav = b.closest('[data-f5-pager]');
    const page = +b.dataset.page;
    render(nav, { page });
    emit(nav, 'page', { page });
    const again = nav.querySelector(`[data-page="${page}"][aria-current], [rel="${b.getAttribute('rel')}"]`);
    if (again) again.focus();
  });

  const init = () => document.querySelectorAll('[data-f5-pager]').forEach(n => render(n));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.F5Pager = { render, pagesFor };
})();

/* ---- charts.js ---- */
/* ==========================================================================
   Framework5 — charts.js
   Draws Framework5 charts as SVG at the element's real pixel size (crisp
   1px grid, exact 2px lines, round circles at any zoom) and redraws on
   resize. Load after framework5.css; no dependencies.

   <figure class="f5-chart" aria-label="Summary sentence" data-f5-chart='{
     "type": "line",                       line | bar | donut | rings
     "labels": ["Jan", "Feb", ...],        x categories (line, bar)
     "series": [
       { "name": "Subscriptions", "values": [18, 21, ...], "area": true },
       { "name": "2025", "values": [...], "dash": true }
     ],
     "format": { "prefix": "$", "suffix": "k", "decimals": 1 },
     "highlight": 11,       bar: the one category drawn in the accent
     "min": 0, "max": 50,   optional axis bounds (otherwise nice ticks)
     "tracks": true,        bar: progress-track columns (default) or false
                            for plain bars on a grid (grouped series)
     "center": { "value": "62%", "label": "of plan" },   donut / rings
     "legend": true
   }'></figure>

   Colour: the series with "highlight": true (or the first one) takes the
   page accent, the rest take the neutral ramp --f5-chart-n1..n3. Use
   "tone": "success" | "danger" | "warning" | "1" | "2" | "3" | "accent" to
   force one. Donut / rings series: { "name", "value", "max" (rings) }.

   <svg class="f5-spark" data-f5-spark="3,5,4,8,7,9"></svg>  sparkline

   Keyboard: the chart is focusable; Left / Right / Home / End move
   between points, Escape hides the tooltip. Values are also in a visually
   hidden table, and keyboard moves are announced politely.

   API: window.F5Charts.mount(el), .update(el, data), .refresh()
   ========================================================================== */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let uid = 0;

  /* ---- helpers --------------------------------------------------------- */
  const r2 = v => Math.round(v * 100) / 100;
  const crisp = v => Math.round(v) + 0.5;           // 1px lines on the pixel grid
  function svgEl(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function htmlEl(tag, cls, parent, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const measure = document.createElement('canvas').getContext('2d');
  function textW(t, font = '12px Questrial, Urbanist, sans-serif') {
    measure.font = font;
    return measure.measureText(t).width;
  }
  function fmt(v, f = {}, compact) {
    if (v == null || !Number.isFinite(+v)) return '–';
    if (compact && +v === 0) return '0';
    const o = compact ? { notation: 'compact', maximumFractionDigits: 1 }
                      : { maximumFractionDigits: f.decimals ?? 1 };
    return (f.prefix || '') + new Intl.NumberFormat('en', o).format(v).replace(/(\d)K$/, '$1k') + (f.suffix || '');
  }
  function ticks(lo, hi, count = 4) {
    if (hi === lo) hi = lo + 1;
    const raw = (hi - lo) / count;
    const mag = 10 ** Math.floor(Math.log10(raw));
    // the step that gives the least headroom with at most count + 1 intervals
    let best = null;
    for (const m of [1, 2, 2.5, 5, 10, 20]) {
      const step = m * mag;
      const a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step;
      if ((b - a) / step > count + 1) continue;
      if (!best || b - a < best.b - best.a) best = { a, b, step };
    }
    const out = [];
    for (let v = best.a; v <= best.b + best.step / 1e6; v += best.step) out.push(+v.toFixed(10));
    return out;
  }
  /* Monotone cubic (Fritsch–Carlson): smooth, but never overshoots the
     data, so a curve never dips below zero or invents a peak. */
  function monotone(p) {
    const n = p.length;
    if (!n) return '';
    if (n === 1) return `M${r2(p[0][0])},${r2(p[0][1])}`;
    const dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      t[i] = m[i - 1] * m[i] <= 0 ? 0
        : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    }
    let d = `M${r2(p[0][0])},${r2(p[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += `C${r2(p[i][0] + h)},${r2(p[i][1] + t[i] * h)} ${r2(p[i + 1][0] - h)},${r2(p[i + 1][1] - t[i + 1] * h)} ${r2(p[i + 1][0])},${r2(p[i + 1][1])}`;
    }
    return d;
  }
  function arc(cx, cy, r, a0, a1) {
    // split long sweeps so a full circle still draws
    if (a1 - a0 > Math.PI * 1.5) {
      const mid = (a0 + a1) / 2;
      return arc(cx, cy, r, a0, mid) + arc(cx, cy, r, mid, a1).replace(/^M[^A]+/, '');
    }
    const p = a => `${r2(cx + r * Math.cos(a))},${r2(cy + r * Math.sin(a))}`;
    return `M${p(a0)}A${r2(r)},${r2(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`;
  }
  /* Tone classes: one accent, then the neutral ramp. */
  function tones(series, accentFirst = true) {
    let hi = series.findIndex(s => s.highlight);
    if (hi < 0 && accentFirst) hi = series.findIndex(s => !s.tone);
    let n = 1;
    return series.map((s, i) => 'f5-tone-' + (s.tone || (i === hi ? 'accent' : Math.min(n++, 3))));
  }
  const keyShape = (type, s) => type === 'line' ? (s.dash ? 'dash' : 'line') : 'dot';

  /* ---- shared frame ---------------------------------------------------- */
  function setup(fig, data) {
    const type = data.type || 'line';
    fig.querySelectorAll(':scope > [data-f5-gen], :scope > .f5-chart__head > [data-f5-gen]').forEach(n => n.remove());
    fig.classList.add('f5-chart', 'f5-chart--' + type);
    if ((type === 'donut' || type === 'rings') && data.legend !== false && !fig.classList.contains('f5-chart--stack')) fig.classList.add('f5-chart--side');
    fig.setAttribute('aria-roledescription', 'chart');
    if (!fig.hasAttribute('role') && fig.tagName !== 'FIGURE') fig.setAttribute('role', 'figure');
    fig.tabIndex = 0;

    const series = data.series || [];
    const c = { fig, data, type, series, f: data.format || {}, idx: null };
    c.tones = type === 'bar' ? barTones(data) : tones(series);

    // legend
    const round = type === 'donut' || type === 'rings';
    if (data.legend !== false && (series.length > 1 || round)) {
      const ul = htmlEl('ul', 'f5-legend' + (round ? ' f5-legend--rows' : ''));
      ul.dataset.f5Gen = '';
      ul.setAttribute('aria-hidden', 'true');   // the sr table carries the values
      const total = series.reduce((a, s) => a + (+s.value || 0), 0);
      series.forEach((s, i) => {
        const li = htmlEl('li', 'f5-legend__item ' + c.tones[i], ul);
        htmlEl('i', 'f5-legend__key f5-legend__key--' + keyShape(type, s), li);
        if (!round) { li.append(s.name); return; }
        htmlEl('span', 'f5-legend__name', li, s.name);
        htmlEl('span', 'f5-legend__value', li, s.display ?? (type === 'rings' && s.max != null ? `${fmt(s.value, c.f)} / ${fmt(s.max, c.f)}` : fmt(s.value, c.f)));
        const share = type === 'rings' ? s.value / (s.max || 1) : s.value / (total || 1);
        htmlEl('span', 'f5-legend__share', li, Math.round(share * 100) + '%');
      });
      c.legend = ul;
      const head = fig.querySelector(':scope > .f5-chart__head');
      if (round) fig.append(ul);
      else if (head) { ul.classList.add('f5-legend--end'); head.append(ul); }
      else fig.prepend(ul);
    }

    // plot
    c.plot = htmlEl('div', 'f5-chart__plot');
    c.plot.dataset.f5Gen = '';
    if (round) fig.insertBefore(c.plot, c.legend || null); else fig.append(c.plot);
    c.svg = svgEl('svg', { 'aria-hidden': 'true', focusable: 'false' }, c.plot);
    c.tip = htmlEl('div', 'f5-chart__tip', c.plot);
    c.tip.setAttribute('aria-hidden', 'true');
    if (round) {
      c.center = htmlEl('div', 'f5-chart__center', c.plot);
      c.center.setAttribute('aria-hidden', 'true');
      c.centerValue = htmlEl('span', 'f5-chart__center-value', c.center);
      c.centerLabel = htmlEl('span', 'f5-chart__center-label', c.center);
    }

    // values for screen readers, plus a polite live line for keyboard moves
    // (tables ignore width: 1px, so the hidden box is a wrapper)
    const srBox = htmlEl('div', 'f5-visually-hidden', fig);
    srBox.dataset.f5Gen = '';
    const table = htmlEl('table', '', srBox);
    if (fig.getAttribute('aria-label')) htmlEl('caption', '', table, fig.getAttribute('aria-label'));
    if (round) {
      series.forEach(s => {
        const tr = htmlEl('tr', '', table);
        htmlEl('th', '', tr, s.name).scope = 'row';
        htmlEl('td', '', tr, s.display ?? fmt(s.value, c.f) + (s.max != null ? ' of ' + fmt(s.max, c.f) : ''));
      });
    } else {
      const hr = htmlEl('tr', '', table);
      htmlEl('td', '', hr);
      (data.labels || []).forEach(l => (htmlEl('th', '', hr, l).scope = 'col'));
      series.forEach(s => {
        const tr = htmlEl('tr', '', table);
        htmlEl('th', '', tr, s.name).scope = 'row';
        (s.values || []).forEach(v => htmlEl('td', '', tr, fmt(v, c.f)));
      });
    }
    c.live = htmlEl('p', 'f5-visually-hidden', fig);
    c.live.dataset.f5Gen = '';
    c.live.setAttribute('aria-live', 'polite');
    return c;
  }

  function barTones(data) {
    const s = data.series || [];
    if (s.length > 1) return tones(s, s.some(x => x.highlight));
    return [s[0]?.tone ? 'f5-tone-' + s[0].tone : 'f5-tone-2'];
  }

  /* Tooltip: framework tooltip above the point, clamped to the plot, with
     the arrow still pointing at the point. Flips below near the top. */
  function showTip(c, x, y, title, rows) {
    const t = c.tip;
    t.textContent = '';
    if (title != null) htmlEl('p', 'f5-chart__tip-title', t, title);
    rows.forEach(([tone, shape, name, value]) => {
      const row = htmlEl('div', 'f5-chart__tip-row ' + tone, t);
      htmlEl('i', 'f5-legend__key f5-legend__key--' + shape, row);
      htmlEl('span', '', row, name);
      htmlEl('b', '', row, value);
    });
    t.classList.add('is-on');
    const w = t.offsetWidth, h = t.offsetHeight, W = c.plot.clientWidth;
    const left = Math.max(-8, Math.min(x - w / 2, W - w + 8));
    let top = y - h - 18, below = false;
    if (top < -12) { top = y + 18; below = true; }
    t.classList.toggle('is-below', below);
    t.style.left = left + 'px';
    t.style.top = top + 'px';
    t.style.setProperty('--arrow-x', Math.max(14, Math.min(w - 14, x - left)) + 'px');
  }
  const hideTip = c => c.tip.classList.remove('is-on');

  /* ---- line ------------------------------------------------------------ */
  function drawLine(c, W, H) {
    const { data, series, svg, f } = c;
    const labels = data.labels || [];
    const n = labels.length || Math.max(...series.map(s => s.values.length));
    const all = series.flatMap(s => s.values).filter(Number.isFinite);
    const tk = ticks(data.min ?? Math.min(0, ...all), data.max ?? Math.max(...all), data.ticks || 4);
    const lo = tk[0], hi = tk[tk.length - 1];
    const yl = tk.map(v => fmt(v, f, true));
    const gutter = Math.ceil(Math.max(...yl.map(t => textW(t)))) + 12;
    const x0 = gutter, x1 = W - 6, y0 = 8, y1 = H - 30;
    const X = i => n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
    const Y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
    c.X = X; c.n = n;

    const defs = svgEl('defs', {}, svg);
    const areas = svgEl('g', {}, svg);
    const grid = svgEl('g', { class: 'f5-chart__grid' }, svg);
    const axis = svgEl('g', { class: 'f5-chart__axis' }, svg);
    tk.forEach((v, k) => {
      const y = crisp(Y(v));
      svgEl('line', { x1: x0, x2: x1, y1: y, y2: y, class: k === 0 ? 'is-base' : null }, grid);
      svgEl('text', { x: x0 - 12, y: Y(v), 'text-anchor': 'end', 'dominant-baseline': 'middle' }, axis).textContent = yl[k];
    });
    const lw = Math.max(...labels.map(l => textW(l)), 1) + 16;
    const step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor((x1 - x0) / lw) + 1)));
    c.xText = labels.map((l, i) => {
      if (i % step && i !== n - 1) return null;
      if (i === n - 1 && i % step && (n - 1) % step < step * 0.6) return null;
      const t = svgEl('text', { x: X(i), y: y1 + 12, 'dominant-baseline': 'hanging',
        'text-anchor': n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle' }, axis);
      t.textContent = l;
      return t;
    });

    const lines = svgEl('g', {}, svg);
    c.pts = series.map(s => s.values.map((v, i) => [X(i), Y(v)]));
    // neutral series first, the accent one on top
    const order = series.map((s, i) => i).sort((a, b) => (c.tones[a] === 'f5-tone-accent') - (c.tones[b] === 'f5-tone-accent'));
    order.forEach(i => {
      const s = series[i], d = monotone(c.pts[i]);
      if (s.area) {
        const id = 'f5-area-' + (++uid);
        const g = svgEl('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1, class: c.tones[i] }, defs);
        svgEl('stop', { offset: 0, class: 'f5-chart__area-top' }, g);
        svgEl('stop', { offset: 1, class: 'f5-chart__area-bottom' }, g);
        const last = c.pts[i][c.pts[i].length - 1], first = c.pts[i][0];
        svgEl('path', { d: `${d}L${r2(last[0])},${y1}L${r2(first[0])},${y1}Z`, fill: `url(#${id})`, class: 'f5-chart__area' }, areas);
      }
      const p = svgEl('path', { d, class: `f5-chart__line ${c.tones[i]}${s.dash ? ' is-dash' : ''}` }, lines);
      p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1);
    });

    // hover layer
    const hover = svgEl('g', { visibility: 'hidden' }, svg);
    c.guide = svgEl('line', { class: 'f5-chart__guide', y1: y0, y2: y1 }, hover);
    c.dots = series.map((s, i) => {
      const g = svgEl('g', { class: c.tones[i] }, hover);
      if (c.tones[i] === 'f5-tone-accent') svgEl('circle', { r: 11, class: 'f5-chart__halo' }, g);
      svgEl('circle', { r: 5.5, class: 'f5-chart__dot' }, g);
      return g;
    });
    c.hover = hover;
    c.indexAt = px => Math.max(0, Math.min(n - 1, Math.round((px - x0) / ((x1 - x0) / Math.max(1, n - 1)))));
    c.show = i => {
      const x = X(i);
      c.hover.setAttribute('visibility', 'visible');
      c.guide.setAttribute('x1', crisp(x)); c.guide.setAttribute('x2', crisp(x));
      let top = Infinity;
      c.dots.forEach((g, k) => {
        const v = series[k].values[i];
        g.setAttribute('visibility', Number.isFinite(v) ? 'visible' : 'hidden');
        g.setAttribute('transform', `translate(${r2(x)} ${r2(Y(v))})`);
        if (Number.isFinite(v)) top = Math.min(top, Y(v));
      });
      c.xText.forEach((t, k) => t && t.classList.toggle('is-active', k === i));
      const rows = series.map((s, k) => [c.tones[k], keyShape('line', s), s.name, fmt(s.values[i], f)]);
      showTip(c, x, top, labels[i], rows);
      return `${labels[i]}: ` + rows.map(r => `${r[2]} ${r[3]}`).join(', ');
    };
    c.clear = () => { c.hover.setAttribute('visibility', 'hidden'); c.xText.forEach(t => t && t.classList.remove('is-active')); };
  }

  /* ---- bar ------------------------------------------------------------- */
  function drawBar(c, W, H) {
    const { data, series, svg, f } = c;
    const labels = data.labels || [];
    const n = labels.length;
    const tracks = data.tracks !== false;
    const stacked = tracks && series.length > 1;
    const totals = labels.map((_, i) => stacked ? series.reduce((a, s) => a + (+s.values[i] || 0), 0)
                                                 : Math.max(...series.map(s => +s.values[i] || 0)));
    const tk = ticks(0, data.max ?? Math.max(...totals), data.ticks || 4);
    const hi = data.max ?? tk[tk.length - 1];
    const showAxis = !tracks || data.axis;
    const yl = tk.map(v => fmt(v, f, true));
    const gutter = showAxis ? Math.ceil(Math.max(...yl.map(t => textW(t)))) + 12 : 0;
    const x0 = gutter, x1 = W, y0 = tracks ? 0 : 8, y1 = H - 30;
    const slot = (x1 - x0) / n;
    const Y = v => y1 - v / hi * (y1 - y0);
    c.n = n;

    const grid = svgEl('g', { class: 'f5-chart__grid' }, svg);
    const axis = svgEl('g', { class: 'f5-chart__axis' }, svg);
    if (showAxis) tk.forEach((v, k) => {
      if (!tracks) svgEl('line', { x1: x0, x2: x1, y1: crisp(Y(v)), y2: crisp(Y(v)), class: k === 0 ? 'is-base' : null }, grid);
      svgEl('text', { x: x0 - 12, y: Y(v), 'text-anchor': 'end', 'dominant-baseline': 'middle' }, axis).textContent = yl[k];
    });
    const lw = Math.max(...labels.map(l => textW(l)), 1) + 12;
    const step = Math.max(1, Math.ceil(lw / slot));
    c.xText = labels.map((l, i) => {
      if (i % step) return null;
      const t = svgEl('text', { x: x0 + slot * (i + 0.5), y: y1 + 12, 'text-anchor': 'middle', 'dominant-baseline': 'hanging',
        class: i === data.highlight ? 'is-highlight' : null }, axis);
      t.textContent = l;
      return t;
    });

    const marks = svgEl('g', {}, svg);
    c.cols = [];
    c.tops = [];
    const accentCat = series.length === 1 && data.highlight != null;
    labels.forEach((_, i) => {
      if (tracks) {
        const g = svgEl('g', { class: 'f5-chart__col' }, marks);
        let tw = Math.min(data.barWidth || 40, Math.max(8, slot * 0.62));
        tw = Math.max(6, Math.round(tw / 2) * 2);
        const p = tw >= 24 ? 4 : tw >= 14 ? 3 : 2;
        const x = Math.round(x0 + slot * i + (slot - tw) / 2);
        svgEl('rect', { x, y: y0, width: tw, height: y1 - y0, rx: tw / 2, class: 'f5-chart__track' }, g);
        const iw = tw - 2 * p, avail = y1 - y0 - 2 * p;
        // Stacked: the ends of the stack stay round (concentric with the
        // track); where two segments meet they turn boxy with small corners.
        const joinR = Math.max(2, Math.min(4, iw / 4));
        const segs = series.map((s, k) => ({ k, v: +s.values[i] || 0 })).filter(o => o.v > 0);
        let cur = y1 - p;
        segs.forEach((o, j) => {
          if (j) cur -= p;                                // gap between stacked parts = p
          const rb = j === 0 ? iw / 2 : joinR;
          const rt = j === segs.length - 1 ? iw / 2 : joinR;
          let h = Math.max(rb + rt, o.v / hi * avail);
          h = Math.min(h, cur - (y0 + p));
          if (h <= 0) return;
          const tone = accentCat ? (i === data.highlight ? 'f5-tone-accent' : c.tones[0]) : c.tones[o.k];
          const xl = x + p, xr = x + p + iw, yt = cur - h, yb = cur;
          svgEl('path', { class: 'f5-chart__fill ' + tone, d:
            `M${r2(xl)},${r2(yt + rt)}A${r2(rt)},${r2(rt)} 0 0 1 ${r2(xl + rt)},${r2(yt)}H${r2(xr - rt)}A${r2(rt)},${r2(rt)} 0 0 1 ${r2(xr)},${r2(yt + rt)}` +
            `V${r2(yb - rb)}A${r2(rb)},${r2(rb)} 0 0 1 ${r2(xr - rb)},${r2(yb)}H${r2(xl + rb)}A${r2(rb)},${r2(rb)} 0 0 1 ${r2(xl)},${r2(yb - rb)}Z` }, g);
          cur -= h;
        });
        const drawn = segs.length;
        c.tops.push(drawn ? cur : y1 - p);
        c.cols.push(g);
      } else {
        const g = svgEl('g', { class: 'f5-chart__group' }, marks);
        svgEl('rect', { x: x0 + slot * i + 2, y: y0, width: slot - 4, height: y1 - y0, rx: 8, class: 'f5-chart__band' }, g);
        const m = series.length, gap = 4;
        const bw = Math.max(4, Math.min(data.barWidth || 28, (slot * 0.7 - gap * (m - 1)) / m));
        const gw = bw * m + gap * (m - 1);
        let top = y1;
        series.forEach((s, k) => {
          const v = +s.values[i] || 0;
          const x = x0 + slot * i + (slot - gw) / 2 + k * (bw + gap);
          const y = Y(v), rr = Math.min(6, bw / 2, (y1 - y) );
          top = Math.min(top, y);
          const tone = accentCat ? (i === data.highlight ? 'f5-tone-accent' : c.tones[0]) : c.tones[k];
          if (v <= 0) return;
          svgEl('path', { class: 'f5-chart__bar ' + tone, d:
            `M${r2(x)},${y1}V${r2(y + rr)}A${r2(rr)},${r2(rr)} 0 0 1 ${r2(x + rr)},${r2(y)}H${r2(x + bw - rr)}A${r2(rr)},${r2(rr)} 0 0 1 ${r2(x + bw)},${r2(y + rr)}V${y1}Z` }, g);
        });
        c.tops.push(top);
        c.cols.push(g);
      }
    });

    c.indexAt = px => Math.max(0, Math.min(n - 1, Math.floor((px - x0) / slot)));
    c.show = i => {
      c.cols.forEach((g, k) => g.classList.toggle('is-active', k === i));
      c.xText.forEach((t, k) => t && t.classList.toggle('is-active', k === i));
      const rows = series.map((s, k) => [accentCat ? (i === data.highlight ? 'f5-tone-accent' : c.tones[0]) : c.tones[k], 'dot', s.name, fmt(s.values[i], f)]);
      if (stacked) rows.reverse();                     // same order as the stack, top first
      if (stacked && data.total !== false) rows.push(['', 'none', 'Total', fmt(totals[i], f)]);
      showTip(c, x0 + slot * (i + 0.5), c.tops[i], labels[i], rows);
      return `${labels[i]}: ` + rows.map(r => `${r[2]} ${r[3]}`).join(', ');
    };
    c.clear = () => {
      c.cols.forEach(g => g.classList.remove('is-active'));
      c.xText.forEach(t => t && t.classList.remove('is-active'));
    };
  }

  /* ---- donut ----------------------------------------------------------- */
  function drawDonut(c, W, H) {
    const { data, series, svg, f } = c;
    const S = Math.min(W, H), cx = W / 2, cy = H / 2;
    const thick = data.thickness || Math.max(10, Math.round(S * 0.085));
    const r = S / 2 - thick / 2 - 3;                 // 3px room for the hover grow
    const total = series.reduce((a, s) => a + (+s.value || 0), 0) || 1;
    const live = series.filter(s => +s.value > 0).length;
    // one segment = progress on a track; several = pills with empty gaps
    if (live < 2 || data.track) svgEl('circle', { cx, cy, r, 'stroke-width': thick, class: 'f5-chart__ring-track' }, svg);
    const gapPx = data.gap ?? Math.max(4, Math.round(thick * 0.3));
    const reserve = live > 1 ? (thick + gapPx) / r : 0;   // round caps + clear gap between pills
    let a = -Math.PI / 2 + reserve / 2;
    c.segs = series.map((s, i) => {
      const v = +s.value || 0;
      const sweep = v / total * Math.PI * 2;
      const len = Math.max(0.001, sweep - reserve);
      const p = v > 0 ? svgEl('path', { d: arc(cx, cy, r, a, a + len), 'stroke-width': thick, class: 'f5-chart__seg ' + c.tones[i] }, svg) : null;
      if (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2); p.dataset.i = i; }
      a += sweep;
      return p;
    });
    c.n = series.length;
    c.thick = thick;
    roundCenter(c, S, r, thick, total);
  }

  /* ---- rings (concentric progress) ------------------------------------- */
  function drawRings(c, W, H) {
    const { data, series, svg, f } = c;
    const S = Math.min(W, H), cx = W / 2, cy = H / 2;
    const thick = data.thickness || Math.max(8, Math.round(S * (series.length > 2 ? 0.075 : 0.09)));
    const gap = data.gap ?? Math.max(3, Math.round(thick * 0.35));
    c.segs = series.map((s, k) => {
      const r = S / 2 - 3 - thick / 2 - k * (thick + gap);
      svgEl('circle', { cx, cy, r, 'stroke-width': thick, class: 'f5-chart__ring-track' }, svg);
      const frac = Math.max(0, Math.min(1, (+s.value || 0) / (s.max || 1)));
      const a0 = -Math.PI / 2;
      const p = svgEl('path', { d: arc(cx, cy, r, a0, a0 + Math.max(0.001, frac * Math.PI * 2 - (frac >= 1 ? 0.0001 : 0))), 'stroke-width': thick, class: 'f5-chart__seg ' + c.tones[k] }, svg);
      p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2);
      p.dataset.i = k;
      return p;
    });
    c.n = series.length;
    c.thick = thick;
    const inner = S / 2 - 3 - thick - (series.length - 1) * (thick + gap);
    roundCenter(c, S, inner + thick / 2, thick);
  }

  function roundCenter(c, S, r, thick, total) {
    const { data, series, f } = c;
    const hole = Math.max(0, 2 * r - thick);
    c.center.style.setProperty('--hole', Math.round(hole * 0.84) + 'px');
    c.center.style.setProperty('--f5-chart-center-fs', Math.round(Math.max(16, Math.min(36, hole * 0.2))) + 'px');
    c.center.hidden = hole < 40 && !data.center;
    const rest = () => {
      if (data.center) { c.centerValue.textContent = data.center.value ?? ''; c.centerLabel.textContent = data.center.label ?? ''; }
      else if (c.type === 'donut') { c.centerValue.textContent = fmt(total, f, true); c.centerLabel.textContent = 'Total'; }
      else { const s = series[0]; c.centerValue.textContent = Math.round((s.value / (s.max || 1)) * 100) + '%'; c.centerLabel.textContent = series.length > 1 ? '' : s.name; }
    };
    rest();
    c.indexAt = null;
    c.show = i => {
      const s = series[i];
      c.segs.forEach((p, k) => p && p.setAttribute('stroke-width', k === i ? c.thick + (c.type === 'donut' ? 6 : 0) : c.thick));
      c.legend?.querySelectorAll('.f5-legend__item').forEach((li, k) => li.classList.toggle('is-active', k === i));
      const share = c.type === 'donut' ? s.value / (total || 1) : s.value / (s.max || 1);
      c.centerValue.textContent = c.type === 'donut' ? (s.display ?? fmt(s.value, f, true)) : Math.round(share * 100) + '%';
      c.centerLabel.textContent = s.name;
      return `${s.name}: ${s.display ?? fmt(s.value, f)}` + (s.max != null ? ` of ${fmt(s.max, f)}` : '') + `, ${Math.round(share * 100)}%`;
    };
    c.clear = () => {
      c.segs.forEach(p => p && p.setAttribute('stroke-width', c.thick));
      c.legend?.querySelectorAll('.f5-legend__item').forEach(li => li.classList.remove('is-active'));
      rest();
    };
  }

  const DRAW = { line: drawLine, bar: drawBar, donut: drawDonut, rings: drawRings };

  /* ---- mount / interaction --------------------------------------------- */
  function render(c) {
    const W = c.plot.clientWidth, H = c.plot.clientHeight;
    if (!W || !H) return;
    if (W === c.W && H === c.H && !c.dirty) return;
    c.W = W; c.H = H; c.dirty = false;
    c.svg.textContent = '';
    c.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    hideTip(c);
    DRAW[c.type](c, W, H);
    if (c.idx != null) c.show(c.idx);
  }

  function mount(fig, data) {
    if (!data) {
      try { data = JSON.parse(fig.dataset.f5Chart); }
      catch (e) { console.warn('[Framework5] data-f5-chart is not valid JSON', fig, e); return; }
    }
    if (!DRAW[data.type || 'line']) { console.warn('[Framework5] unknown chart type', data.type); return; }
    const old = fig._f5;
    if (old) ro.unobserve(old.plot);
    const c = setup(fig, data);
    fig._f5 = c;
    const first = !old && !reduced.matches;
    if (first) fig.classList.add('is-entering');
    render(c);
    if (first) requestAnimationFrame(() => requestAnimationFrame(() => fig.classList.remove('is-entering')));
    ro.observe(c.plot);

    if (old) return c;                     // listeners already on fig
    const at = e => {
      const k = fig._f5;
      if (k.indexAt) return k.indexAt(e.clientX - k.plot.getBoundingClientRect().left);
      const seg = e.target.closest?.('.f5-chart__seg');
      return seg ? +seg.dataset.i : null;
    };
    const set = (i, announce) => {
      const k = fig._f5;
      if (i == null) { k.idx = null; hideTip(k); k.clear(); return; }
      k.idx = i;
      const text = k.show(i);
      if (announce) { if (window.F5 && window.F5.announce) window.F5.announce(text); else k.live.textContent = text; }
    };
    fig.addEventListener('pointermove', e => {
      if (!fig._f5.plot.contains(e.target)) return;
      const i = at(e);
      if (i != null && i !== fig._f5.idx) set(i);
      else if (i == null && !fig._f5.indexAt && fig._f5.idx != null && document.activeElement !== fig) set(null);
    });
    fig.addEventListener('pointerleave', () => { if (document.activeElement !== fig) set(null); });
    fig.addEventListener('focus', () => {
      const k = fig._f5;
      if (fig.matches(':focus-visible')) set(k.idx ?? (k.data.highlight ?? (k.type === 'line' || k.type === 'bar' ? k.n - 1 : 0)), true);
    });
    fig.addEventListener('blur', () => set(null));
    fig.addEventListener('keydown', e => {
      const k = fig._f5;
      const cur = k.idx ?? -1;
      const map = { ArrowRight: cur + 1, ArrowDown: cur + 1, ArrowLeft: cur - 1, ArrowUp: cur - 1, Home: 0, End: k.n - 1 };
      if (e.key === 'Escape') { set(null); return; }
      if (!(e.key in map)) return;
      e.preventDefault();
      set(Math.max(0, Math.min(k.n - 1, map[e.key])), true);
    });
    return c;
  }

  /* ---- sparkline ------------------------------------------------------- */
  function spark(svg) {
    const vals = (svg.dataset.f5Spark || '').split(/[\s,]+/).map(Number).filter(Number.isFinite);
    const W = svg.clientWidth || svg.getBoundingClientRect().width, H = svg.clientHeight || svg.getBoundingClientRect().height;
    if (!W || !H || vals.length < 2) return;
    if (svg._f5w === W && svg._f5h === H && svg._f5v === svg.dataset.f5Spark) return;
    svg._f5w = W; svg._f5h = H; svg._f5v = svg.dataset.f5Spark;
    svg.textContent = '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!svg.hasAttribute('aria-label')) svg.setAttribute('aria-hidden', 'true');
    else svg.setAttribute('role', 'img');
    const pad = 4;
    let lo = Math.min(...vals), hi = Math.max(...vals);
    // a near-flat series stays near-flat: the range is at least 30% of the level
    const span = Math.max(hi - lo, Math.abs((hi + lo) / 2) * 0.3, 1e-9);
    const mid = (hi + lo) / 2; lo = mid - span / 2; hi = mid + span / 2;
    const pts = vals.map((v, i) => [pad + (W - 2 * pad) * i / (vals.length - 1), pad + (H - 2 * pad) * (1 - (v - lo) / (hi - lo))]);
    const d = monotone(pts);
    if (svg.classList.contains('f5-spark--area')) {
      const id = 'f5-spark-' + (++uid);
      const g = svgEl('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, svgEl('defs', {}, svg));
      svgEl('stop', { offset: 0, class: 'f5-chart__area-top' }, g);
      svgEl('stop', { offset: 1, class: 'f5-chart__area-bottom' }, g);
      svgEl('path', { d: `${d}L${r2(pts.at(-1)[0])},${H}L${r2(pts[0][0])},${H}Z`, fill: `url(#${id})`, class: 'f5-chart__area' }, svg);
    }
    svgEl('path', { d, class: 'f5-chart__line' }, svg);
    const end = pts[pts.length - 1];
    svgEl('circle', { cx: r2(end[0]), cy: r2(end[1]), r: 3, class: 'f5-chart__end' }, svg);
  }

  /* ---- boot ------------------------------------------------------------ */
  const ro = new ResizeObserver(entries => {
    for (const e of entries) {
      const t = e.target;
      if (t.matches('.f5-spark')) spark(t);
      else { const fig = t.closest('.f5-chart'); if (fig?._f5) render(fig._f5); }
    }
  });
  function refresh(root = document) {
    root.querySelectorAll('[data-f5-chart]').forEach(fig => { if (!fig._f5) mount(fig); else { fig._f5.dirty = true; render(fig._f5); } });
    root.querySelectorAll('[data-f5-spark]').forEach(s => { s._f5w = 0; spark(s); ro.observe(s); });
  }
  window.F5Charts = {
    mount,
    update: (fig, data) => { fig.dataset.f5Chart = JSON.stringify(data); return mount(fig, data); },
    refresh,
    spark,
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => refresh());
  else refresh();
  // labels are measured with the UI font: redraw once fonts are in
  document.fonts?.ready.then(() => refresh());
})();

/* ---- toast.js ---- */
/* Framework5 — toast.js: notifications you can trigger from code.
   Load after events.js:  <script src="framework5/toast.js" defer></script>
   Styles: .f5-toast in components.css, behaviour states in toast.css.

   const t = F5.toast({
     title: 'Moved to trash',            required; one line, ellipsized
     text: '3 files',                    optional second line (12px)
     tone: 'success' | 'danger' | 'warning' | 'accent' | 'neutral' (default)
     icon: 'delete',                     Material Symbols name; each tone has a default
     action: { label: 'Undo', onClick(toast, event) { … } },
                                         one action at most (a toast stays compact);
                                         return false from onClick to keep it open
     close: true,                        × button; default: true unless there is an action
     duration: 6000,                     ms before it leaves by itself; 0 = stays until closed.
                                         Default grows with the text (4–9 s), at least 8 s with
                                         an action or for danger, so there is time to react
     id: 'offline',                      a second toast with the same id updates the first
                                         instead of stacking a duplicate
   });
   t.update({ title, text, tone, icon, action, duration })   change it in place
   t.dismiss()                                             let it leave
   t.closed                                                Promise → reason
   t.el                                                    the .f5-toast element

   Shortcuts: F5.toast.success(title, text?, opts?), .error(…), .warning(…), .info(…)
   F5.toast.promise(promise, { loading, success, error })  one toast that shows a
     spinning icon while waiting, then success / error (strings, options, or
     functions of the result / error).
   F5.toast.dismissAll()
   F5.toast.config({ max: 3, hotkey: 'alt+t' })
   F5.notify = F5.toast (same thing).

   Markup, no code:
     <button data-f5-toast="Link copied" data-f5-toast-text="Paste it anywhere"
             data-f5-toast-tone="success" data-f5-toast-icon="link">Copy link</button>
     Toasts already in .f5-toast-region when the page loads get working close
     buttons and leave after data-f5-duration ms (if set).

   Behaviour
   - Stacking: the newest toast sits nearest the navbar; older ones glide up.
     At most `max` (3) are on screen (2 on a phone held sideways); the rest wait
     and come in as space frees. On touch, swipe a toast sideways to dismiss it.
   - Auto-dismiss pauses while the pointer is over the toasts, while focus is
     inside them, and while the tab is hidden, then resumes with the time left.
   - Keyboard: Alt+T moves focus to the newest toast, Escape closes the
     focused toast, focus then goes back to where it was.
   - Screen readers: each toast is announced once through F5.announce (danger
     assertively), so nothing is read twice.
   - Reduced motion: no slide or glide, just a short fade.
   - Events (bubble to document): f5:open { component: 'toast', toast },
     f5:close { component: 'toast', toast, reason: 'timeout' | 'close' |
     'action' | 'escape' | 'api' | 'replaced' }, f5:action { component: 'toast',
     action, toast } (cancelable: preventDefault keeps the toast open).
*/
(() => {
  const F5 = window.F5;
  if (!F5 || !F5.emit) { console.warn('Framework5: load events.js before toast.js'); return; }
  if (F5.toast) return;

  const cfg = { max: 3, hotkey: 'alt+t' };
  const ICONS = { success: 'check', danger: 'error', warning: 'warning', accent: 'bolt', neutral: 'info', busy: 'progress_activity' };
  const TONES = ['success', 'danger', 'warning', 'accent'];

  let region;
  const shown = [];     // handles on screen, oldest first
  const waiting = [];   // handles queued
  const byId = new Map();
  let paused = false;
  let returnFocus = null;

  // a phone on its side has little height: at most two toasts there
  const short = matchMedia('(max-height: 500px)');
  const maxShown = () => (short.matches ? Math.min(cfg.max, 2) : cfg.max);

  /* ---- region --------------------------------------------------------- */
  function getRegion() {
    if (region?.isConnected) return region;
    region = document.querySelector('.f5-toast-region');
    if (!region) {
      region = document.createElement('section');
      region.className = 'f5-toast-region';
      document.body.append(region);
    }
    // Announcements go through F5.announce, so the region itself is not live
    // (a live region would read each toast a second time).
    region.removeAttribute('aria-live');
    region.setAttribute('aria-label', region.getAttribute('aria-label') || 'Notifications');
    if (!region.hasAttribute('role')) region.setAttribute('role', 'region');
    if (!region._f5Swipe) { region._f5Swipe = true; swipeable(region); }
    region.addEventListener('pointerenter', () => setPaused(true));
    region.addEventListener('pointerleave', () => setPaused(region.contains(document.activeElement)));
    region.addEventListener('focusin', e => {
      if (!returnFocus && e.relatedTarget && !region.contains(e.relatedTarget)) returnFocus = e.relatedTarget;
      setPaused(true);
    });
    region.addEventListener('focusout', e => {
      if (!region.contains(e.relatedTarget)) { setPaused(region.matches(':hover')); if (e.relatedTarget) returnFocus = null; }
    });
    return region;
  }

  // Touch: swipe a toast sideways to dismiss it (sheets already drag down).
  function swipeable(r) {
    let drag = null;
    r.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || e.button) return;
      const t = e.target.closest('.f5-toast');
      if (!t || t.classList.contains('is-leaving') || e.target.closest('button, a, input')) return;
      drag = { t, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, id: e.pointerId, on: false };
    });
    r.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // a scroll, not a swipe
        if (Math.abs(dx) < 8) return;
        drag.on = true;
        drag.t.setPointerCapture?.(e.pointerId);
        drag.t.style.transition = 'none';
      }
      drag.dx = dx;
      drag.t.style.translate = `${dx}px 0`;
      drag.t.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 240));
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { t, dx, t0, on } = drag; drag = null;
      if (!on) return;
      const fast = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.5;
      t.style.transition = `translate ${dur()}ms ${EASE}, opacity ${dur()}ms ${EASE}`;
      if (Math.abs(dx) > 80 || (fast && Math.abs(dx) > 24)) {
        t.style.translate = `${Math.sign(dx) * (t.offsetWidth + 40)}px 0`;
        t.style.opacity = '0';
        t._f5Toast?.dismiss('swipe');
      } else {
        t.style.translate = ''; t.style.opacity = '';
      }
    };
    r.addEventListener('pointerup', end);
    r.addEventListener('pointercancel', end);
  }

  function setPaused(p) {
    p = p || document.hidden;
    if (p === paused) return;
    paused = p;
    shown.forEach(h => (p ? h._pause() : h._resume()));
  }
  document.addEventListener('visibilitychange', () => setPaused(document.hidden || !!region?.matches(':hover') || !!region?.contains(document.activeElement)));

  /* ---- build ---------------------------------------------------------- */
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const icon = name => { const i = el('span', 'f5-icon', name); i.setAttribute('aria-hidden', 'true'); return i; };

  function defaultDuration(o) {
    const chars = (o.title || '').length + (o.text || '').length;
    let ms = Math.min(9000, Math.max(4000, 4000 + chars * 50));
    if (o.action || o.tone === 'danger') ms = Math.max(ms, 8000);
    return ms;
  }

  function render(h) {
    const o = h.opts;
    const t = h.el;
    const tone = TONES.includes(o.tone) ? o.tone : null;
    t.className = 'f5-toast' + (tone ? ' f5-toast--' + tone : '') + (o.busy ? ' is-busy' : '');
    t.replaceChildren();

    const ic = el('span', 'f5-toast__icon');
    ic.append(icon(o.busy ? ICONS.busy : (o.icon || ICONS[tone || 'neutral'])));
    t.append(ic);

    const body = el('span', 'f5-toast__body');
    body.append(el('span', 'f5-toast__title', o.title || ''));
    if (o.text) body.append(el('span', 'f5-toast__text', o.text));
    t.append(body);

    if (o.action && o.action.label) {
      const b = el('button', 'f5-btn f5-btn--sm', o.action.label);
      b.type = 'button';
      b.addEventListener('click', e => runAction(h, e));
      t.append(b);
    }
    const close = o.close ?? !o.action;
    if (close) {
      const c = el('button', 'f5-toast__close');
      c.type = 'button';
      c.setAttribute('aria-label', 'Dismiss notification');
      c.append(icon('close'));
      c.addEventListener('click', () => h.dismiss('close'));
      t.append(c);
    }
  }

  function runAction(h, e) {
    const a = h.opts.action;
    const go = F5.emit(h.el, 'action', { component: 'toast', action: a.id || a.label, toast: h }, { cancelable: true });
    if (!go) return;
    let keep = false;
    try { keep = a.onClick?.(h, e) === false; } catch (err) { console.error(err); }
    if (!keep && a.dismiss !== false) h.dismiss('action');
  }

  function announce(h) {
    const o = h.opts;
    if (o.announce === false) return;
    F5.announce([o.title, o.text].filter(Boolean).join('. '), { assertive: o.tone === 'danger' });
  }

  /* ---- motion --------------------------------------------------------- */
  const dur = () => (F5.reducedMotion() ? 120 : 260);
  const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

  // FLIP: remember where the other toasts were, change the DOM, then let them
  // glide from the old spot to the new one. Skipped under reduced motion.
  function glide(change) {
    const r = getRegion();
    const items = [...r.querySelectorAll(':scope > .f5-toast:not(.is-leaving)')];
    const before = new Map(items.map(i => [i, i.getBoundingClientRect().top]));
    change();
    if (F5.reducedMotion()) return;
    for (const [i, top] of before) {
      if (!i.isConnected || i.classList.contains('is-leaving')) continue;
      const dy = top - i.getBoundingClientRect().top;
      if (Math.abs(dy) < 0.5) continue;
      i.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: dur(), easing: EASE });
    }
  }

  /* ---- handle --------------------------------------------------------- */
  function createHandle(opts) {
    let timer = 0, left = 0, started = 0, resolve;
    const h = {
      el: el('div', 'f5-toast'),
      opts: { ...opts },
      state: 'new',
      closed: new Promise(r => { resolve = r; }),
      update(next = {}) {
        Object.assign(h.opts, next);
        if (!('duration' in next) && ('action' in next || 'tone' in next || 'title' in next || 'text' in next)) h.opts.duration = undefined;
        render(h);
        if (h.state === 'shown') { announce(h); h._arm(); }
        return h;
      },
      dismiss(reason = 'api') {
        if (h.state === 'gone' || h.state === 'leaving') return h;
        clearTimeout(timer);
        if (h.state !== 'shown') {
          // still waiting: drop it quietly
          const i = waiting.indexOf(h); if (i >= 0) waiting.splice(i, 1);
          finish(reason);
          return h;
        }
        leave(h, reason, finish);
        return h;
      },
      _arm() {
        clearTimeout(timer);
        const d = h.opts.busy ? 0 : (h.opts.duration ?? defaultDuration(h.opts));
        left = d && Number.isFinite(d) ? d : 0;
        if (left && !paused) h._resume();
      },
      _pause() {
        if (!timer) return;
        clearTimeout(timer); timer = 0;
        left = Math.max(0, left - (performance.now() - started));
      },
      _resume() {
        if (!left || timer || h.state !== 'shown') return;
        started = performance.now();
        timer = setTimeout(() => { timer = 0; h.dismiss('timeout'); }, left);
      },
    };
    function finish(reason) {
      h.state = 'gone';
      if (h.opts.id && byId.get(h.opts.id) === h) byId.delete(h.opts.id);
      resolve(reason);
    }
    h.el._f5Toast = h;
    return h;
  }

  function show(h) {
    const r = getRegion();
    if (!h.el.childNodes.length) render(h);
    if (shown.length >= maxShown()) { waiting.push(h); h.state = 'waiting'; return; }
    h.state = 'shown';
    shown.push(h);
    // newest nearest the navbar: the region is column-reverse, so first child = bottom
    glide(() => r.prepend(h.el));
    if (F5.reducedMotion()) h.el.style.animation = 'none';
    announce(h);
    h._arm();
    F5.emit(h.el, 'open', { component: 'toast', toast: h });
  }

  function leave(h, reason, finish) {
    h.state = 'leaving';
    const t = h.el;
    const hadFocus = t.contains(document.activeElement);
    t.classList.add('is-leaving');
    const a = F5.reducedMotion()
      ? t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur(), easing: 'linear', fill: 'forwards' })
      : t.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px) scale(.96)' }], { duration: dur(), easing: EASE, fill: 'forwards' });
    let done = false;
    const remove = () => {
      if (done) return; done = true;
      const i = shown.indexOf(h); if (i >= 0) shown.splice(i, 1);
      F5.emit(t, 'close', { component: 'toast', toast: h, reason });   // while still in the page, so it bubbles
      glide(() => t.remove());
      if (hadFocus) {
        const next = shown[shown.length - 1]?.el.querySelector('button');
        if (next) next.focus({ preventScroll: true });
        else if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
        if (!next) returnFocus = null;
      }
      if (!region?.matches(':hover') && !region?.contains(document.activeElement)) setPaused(false);
      finish(reason);
      if (waiting.length && shown.length < maxShown()) show(waiting.shift());
    };
    a.onfinish = remove;
    setTimeout(remove, dur() + 200);   // in case the animation never finishes (hidden tab)
  }

  /* ---- public --------------------------------------------------------- */
  function toast(opts) {
    if (typeof opts === 'string') opts = { title: opts };
    opts = { ...opts };
    if (opts.id && byId.has(opts.id)) {
      const old = byId.get(opts.id);
      if (old.state === 'shown' || old.state === 'waiting') return old.update(opts);
    }
    const h = createHandle(opts);
    if (opts.id) byId.set(opts.id, h);
    F5.ready(() => show(h));
    return h;
  }
  const tone = t => (title, text, opts) => toast({ ...(typeof text === 'object' ? text : { text }), ...opts, title, tone: t });
  toast.success = tone('success');
  toast.error = tone('danger');
  toast.warning = tone('warning');
  toast.info = tone('neutral');
  toast.dismissAll = () => { [...waiting].forEach(h => h.dismiss('api')); [...shown].forEach(h => h.dismiss('api')); };
  toast.config = (o = {}) => Object.assign(cfg, o);
  toast.promise = (promise, m = {}) => {
    const pick = (v, arg) => {
      const r = typeof v === 'function' ? v(arg) : v;
      return typeof r === 'string' ? { title: r } : (r || {});
    };
    const h = toast({ ...pick(m.loading || 'Working…'), busy: true, close: false, duration: 0 });
    Promise.resolve(promise).then(
      res => h.update({ busy: false, close: undefined, tone: 'success', duration: undefined, ...pick(m.success || 'Done', res) }),
      err => h.update({ busy: false, close: undefined, tone: 'danger', duration: undefined, ...pick(m.error || 'Something went wrong', err) }),
    );
    return h;
  };
  F5.toast = toast;
  F5.notify = toast;

  /* ---- markup: triggers, server-rendered toasts, keys ------------------ */
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-f5-toast]');
    if (!b || b.closest('.f5-toast')) return;
    const d = b.dataset;
    toast({
      title: d.f5Toast, text: d.f5ToastText, tone: d.f5ToastTone, icon: d.f5ToastIcon,
      duration: d.f5ToastDuration != null ? +d.f5ToastDuration : undefined, id: d.f5ToastId,
    });
  });

  function adopt(t) {
    if (t._f5Toast) return;
    const h = createHandle({ duration: t.dataset.f5Duration != null ? +t.dataset.f5Duration : 0, announce: false });
    h.el = t; t._f5Toast = h; h.state = 'shown';
    shown.push(h);
    t.querySelector('.f5-toast__close')?.addEventListener('click', () => h.dismiss('close'));
    h._arm();
  }

  document.addEventListener('keydown', e => {
    const t = e.target.closest?.('.f5-toast');
    if (e.key === 'Escape' && t?._f5Toast) { e.preventDefault(); t._f5Toast.dismiss('escape'); return; }
    if (!cfg.hotkey || !shown.length) return;
    const [mod, k] = cfg.hotkey.toLowerCase().split('+');
    if (e[mod + 'Key'] && e.code === 'Key' + k.toUpperCase()) {
      const btn = shown[shown.length - 1].el.querySelector('button');
      if (btn) { e.preventDefault(); btn.focus(); }
    }
  });

  F5.ready(() => {
    const r = document.querySelector('.f5-toast-region');
    if (!r) return;
    getRegion();
    r.querySelectorAll(':scope > .f5-toast').forEach(adopt);
  });
})();

/* ---- content.js ---- */
/* Framework5 — content.js (optional, load after framework5.js)
   1. Code blocks (.f5-code):
      - splits <code> into .f5-code__line spans (only when the block asks for
        line numbers, marked lines or a diff), keeping highlight spans intact
      - data-f5-mark="2,4-6" marks lines; data-f5-diff colours +/− lines
      - [data-f5-copy] buttons copy the block's text (without line numbers or
        prompts), flash a check and say "Copied" (tooltip + live region).
        data-f5-copy="#id" copies another element instead.
   2. Video (.f5-video): clicking the play button swaps the poster for the
      player: an iframe from data-f5-embed, or the <video> inside.
*/
(() => {
  /* ---- 1. code lines ------------------------------------------------------ */
  function ranges(spec) {
    const out = new Set();
    for (const part of String(spec || '').split(',')) {
      const [a, b] = part.trim().split('-').map(Number);
      if (!a) continue;
      for (let i = a; i <= (b || a); i++) out.add(i);
    }
    return out;
  }

  // Split highlighted HTML into lines, closing and reopening any element
  // that spans a line break so each line is well-formed on its own.
  function splitLines(code) {
    const lines = [[]];
    const open = [];
    const walk = node => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          const parts = child.data.split('\n');
          parts.forEach((txt, i) => {
            if (i > 0) { lines.push([]); }
            if (txt) lines[lines.length - 1].push({ text: txt, stack: open.slice() });
          });
        } else if (child.nodeType === 1) {
          open.push(child);
          walk(child);
          open.pop();
        }
      }
    };
    walk(code);
    if (lines.length > 1 && lines[lines.length - 1].length === 0) lines.pop();   // trailing newline
    return lines.map(segs => {
      const line = document.createElement('span');
      line.className = 'f5-code__line';
      for (const seg of segs) {
        let target = line;
        for (const el of seg.stack) {
          const copy = el.cloneNode(false);
          target.appendChild(copy);
          target = copy;
        }
        target.appendChild(document.createTextNode(seg.text));
      }
      return line;
    });
  }

  function setupCode(block) {
    const code = block.querySelector('pre > code');
    if (!code || code.dataset.f5Split) return;
    const marks = ranges(block.dataset.f5Mark);
    const diff = block.hasAttribute('data-f5-diff');
    if (!block.hasAttribute('data-f5-lines') && !marks.size && !diff) return;
    const lines = splitLines(code);
    code.textContent = '';
    lines.forEach((line, i) => {
      if (marks.has(i + 1)) line.classList.add('is-marked');
      if (diff) {
        const first = line.firstChild;
        const text = line.textContent;
        const sign = text[0];
        if (sign === '+' || sign === '-' || sign === '−') {
          line.classList.add(sign === '+' ? 'is-add' : 'is-del');
          // move the sign into its own column
          let n = line;
          while (n.firstChild && n.firstChild.nodeType === 1) n = n.firstChild;
          const t = n.firstChild;
          if (t && t.nodeType === 3) t.data = t.data.slice(1);
          const s = document.createElement('span');
          s.className = 'f5-code__sign';
          s.setAttribute('aria-hidden', 'true');
          s.textContent = sign === '+' ? '+' : '−';
          line.insertBefore(s, line.firstChild);
          const sr = document.createElement('span');
          sr.className = 'f5-visually-hidden';
          sr.textContent = sign === '+' ? 'Added: ' : 'Removed: ';
          line.insertBefore(sr, s);
        } else if (first) {
          // context line: drop the diff's leading space so columns line up
          let n = line;
          while (n.firstChild && n.firstChild.nodeType === 1) n = n.firstChild;
          const t = n.firstChild;
          if (t && t.nodeType === 3 && t.data[0] === ' ') t.data = t.data.slice(1);
          const s = document.createElement('span');
          s.className = 'f5-code__sign';
          s.setAttribute('aria-hidden', 'true');
          line.insertBefore(s, line.firstChild);
        }
      }
      code.appendChild(line);   // block-level lines: no '\n' between them, or pre doubles the spacing
    });
    code.dataset.f5Split = '1';
  }

  function codeText(btn) {
    const sel = btn.dataset.f5Copy;
    const src = sel && sel.startsWith('#') ? document.querySelector(sel)
      : btn.closest('.f5-code')?.querySelector('pre > code');
    if (!src) return '';
    const clone = src.cloneNode(true);
    clone.querySelectorAll('.f5-code__sign, .f5-visually-hidden, .pr').forEach(n => n.remove());
    const lines = clone.querySelectorAll('.f5-code__line');
    // a diff copies the result: removed lines are left out
    if (lines.length) return [...lines].filter(l => !l.classList.contains('is-del')).map(l => l.textContent).join('\n');
    return clone.textContent.replace(/\n$/, '');
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      return ok;
    }
  }

  let live;
  function say(msg) {
    if (!live) {
      live = document.createElement('span');
      live.className = 'f5-visually-hidden';
      live.setAttribute('role', 'status');
      document.body.appendChild(live);
    }
    live.textContent = '';
    setTimeout(() => { live.textContent = msg; }, 30);
  }

  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-f5-copy]');
    if (btn) {
      const ok = await copy(codeText(btn));
      const icon = btn.querySelector('.f5-icon');
      const tip = btn.parentElement?.classList.contains('f5-tooltip-host') ? btn.parentElement.querySelector('.f5-tooltip') : null;
      btn._f5 ??= { icon: icon?.textContent, tip: tip?.textContent };
      clearTimeout(btn._f5.t);
      if (ok) {
        btn.classList.add('is-copied');
        if (icon) icon.textContent = 'check';
        if (tip) tip.textContent = 'Copied';
        say('Copied to clipboard');
      } else {
        say('Copy failed. Select the code and copy it by hand.');
      }
      btn._f5.t = setTimeout(() => {
        btn.classList.remove('is-copied');
        if (icon) icon.textContent = btn._f5.icon;
        if (tip) tip.textContent = btn._f5.tip;
      }, 1600);
      return;
    }

    /* ---- 2. video -------------------------------------------------------- */
    const play = e.target.closest('.f5-video__play');
    const video = play?.closest('.f5-video');
    if (!video) return;
    const src = video.dataset.f5Embed;
    const native = video.querySelector('video');
    if (!src && !native) return;   // plain link: let it navigate
    e.preventDefault();
    if (src) {
      const frame = document.createElement('iframe');
      frame.src = src;
      frame.title = play.textContent.trim() || 'Video';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      video.appendChild(frame);
      frame.focus();
    } else {
      native.controls = true;
      native.play?.();
      native.focus();
    }
    video.classList.add('is-playing');
  });

  const init = () => document.querySelectorAll('.f5-code').forEach(setupCode);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.F5Content = { setupCode };
})();
