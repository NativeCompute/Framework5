/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
