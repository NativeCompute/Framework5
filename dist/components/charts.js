/*! Framework5 v0.1.0 | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */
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
