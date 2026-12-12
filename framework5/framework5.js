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
    if (opener) document.getElementById(opener.dataset.f5Open)?.showModal?.();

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

  function setDirty(nav, dirty) {
    if (nav.classList.contains('is-dirty') === dirty) return;
    const prompt = nav.querySelector('.f5-navbar__prompt');
    const items = nav.querySelectorAll('.f5-navbar__item, .f5-navbar__sep');
    const apply = () => {
      nav.classList.toggle('is-dirty', dirty);
      nav.classList.toggle('is-returning', !dirty);
      if (prompt) prompt.inert = !dirty;
      items.forEach(i => { i.inert = dirty; });
    };
    if (reduced()) { apply(); return; }
    // Morph the shell's width from the old content to the new content.
    const from = nav.getBoundingClientRect().width;
    apply();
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

  document.querySelectorAll('.f5-navbar[data-f5-guard]').forEach(nav => {
    const form = document.getElementById(nav.dataset.f5Guard);
    if (!form) return;
    const prompt = nav.querySelector('.f5-navbar__prompt');
    if (prompt) prompt.inert = true;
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
