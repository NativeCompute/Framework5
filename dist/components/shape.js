/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
