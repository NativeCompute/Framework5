/* Framework5 — optional progressive enhancement. Everything works without it.
   What it adds:
   1. Tabs: [role="tablist"] with .f5-tab[role="tab"] switches panels
      (aria-selected, hidden, roving tabindex, arrow/Home/End keys).
   2. Dialogs: any element with data-f5-open="dialogId" calls showModal() on a
      <dialog class="f5-modal">; data-f5-close closes the nearest dialog.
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
})();
