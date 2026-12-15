/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
