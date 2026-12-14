/*! Framework5 v1.0.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
