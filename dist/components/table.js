/*! Framework5 v1.0.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
