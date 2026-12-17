/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
