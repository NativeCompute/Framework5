/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
