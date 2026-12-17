/* Browser checks with Playwright. node --test tests/browser.test.mjs
   Chromium by default; F5_BROWSER=webkit (Safari's engine) or firefox runs
   the same checks there (CI runs all three).
   Serves the repo on a local port; every page must load without errors and
   without touching another host, and the event API must behave as documented. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as playwright from 'playwright';
import { SCRIPTS, COMPONENT_SHEETS } from '../tools/build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const pages = ['docs', 'mockups'].flatMap(d => readdirSync(join(ROOT, d)).filter(f => f.endsWith('.html')).map(f => `${d}/${f}`));

let server, base, browser;
before(async () => {
  server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(ROOT, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  const engine = process.env.F5_BROWSER || 'chromium';
  if (!['chromium', 'webkit', 'firefox'].includes(engine)) throw new Error(`F5_BROWSER=${engine}: use chromium, webkit or firefox`);
  browser = await playwright[engine].launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function open(path, { width = 1280, height = 900 } = {}) {
  const page = await browser.newPage({ viewport: { width, height } });
  const problems = [];
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) problems.push('external: ' + r.url()); });
  page.on('requestfailed', r => { if (r.url().startsWith(base)) problems.push('failed: ' + r.url()); });
  await page.goto(base + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return { page, problems };
}

for (const path of pages) {
  test(`${path} loads cleanly, self-hosted fonts only`, async () => {
    const { page, problems } = await open(path);
    await page.waitForTimeout(150);
    assert.deepEqual(problems, []);
    const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '')));
    assert.ok(fonts.includes('Urbanist'), 'Urbanist loaded');
    if (await page.locator('.f5-icon').count()) assert.ok(fonts.includes('Material Symbols Rounded'), 'icon font loaded');
    await page.close();
  });
}

// what sticks out past the right edge (deepest elements first), for failure messages
const overflowers = () => {
  const W = document.documentElement.clientWidth, out = [];
  for (const el of document.body.querySelectorAll('*')) {
    // content inside a scroll box (code lines) is meant to run past the screen: name the box instead
    let p = el.parentElement, inScroller = false;
    for (; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') { inScroller = p.getBoundingClientRect().right <= W + 0.01; break; }
    if (inScroller) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.right > W + 0.01 && ![...el.children].some(c => c.getBoundingClientRect().right > W + 0.01))
      out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} right=${r.right.toFixed(2)}`);
  }
  if (!out.length) {   // nothing in the layout sticks out: look at the widest boxes and their pseudo-elements
    const wide = [...document.querySelectorAll('*')].map(el => [el, el.getBoundingClientRect().right]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    for (const [el, right] of wide) out.push(`widest ${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} right=${right.toFixed(2)} scrollW=${el.scrollWidth}`);
  }
  return out.slice(0, 4).join(', ');
};

for (const path of pages.filter(p => p.startsWith('mockups/'))) {
  test(`${path} has no horizontal overflow at 375px`, async () => {
    const { page } = await open(path, { width: 375, height: 812 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `page is ${over}px wider than the viewport (${over > 0 ? await page.evaluate(overflowers) : ''})`);
    await page.close();
  });
}

test('icons render as glyphs, not ligature text', async () => {
  const { page } = await open('docs/components.html');
  const w = await page.evaluate(() => {
    const i = document.querySelector('.f5-icon');
    const r = i.getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  assert.ok(w.w <= w.h * 1.5, `icon is ${w.w}px wide for ${w.h}px tall: the font didn't load`);
  await page.close();
});

test('F5 event API: on / once / off / emit / delegated selectors', async () => {
  const { page } = await open('docs/behaviour.html');
  const r = await page.evaluate(() => {
    const out = { on: 0, once: 0, deleg: 0, cancelled: null };
    const el = document.createElement('div'); el.className = 'probe'; document.body.append(el);
    const h = () => out.on++;
    F5.on(el, 'ping', h);
    F5.once('f5:ping', () => out.once++);
    F5.on('.probe', 'ping pong', () => out.deleg++);
    F5.emit(el, 'ping'); F5.emit(el, 'f5:ping'); F5.emit(el, 'pong');
    F5.off(el, 'ping', h); F5.emit(el, 'ping');
    el.addEventListener('f5:ask', e => e.preventDefault());
    out.cancelled = F5.emit(el, 'ask', {}, { cancelable: true }) === false;
    return out;
  });
  assert.deepEqual(r, { on: 2, once: 1, deleg: 4, cancelled: true });
  await page.close();
});

test('breakpoints: tokens, F5.breakpoints and F5.below/above agree', async () => {
  const { page } = await open('docs/foundations.html', { width: 375, height: 800 });
  const r = await page.evaluate(() => ({ bp: F5.breakpoints, belowMd: F5.below('md'), aboveMd: F5.above('md'), belowXs: F5.below('xs') }));
  assert.deepEqual(r.bp, { xs: 420, sm: 480, md: 640, lg: 1024, xl: 1280 });
  assert.equal(r.belowMd, true); assert.equal(r.aboveMd, false); assert.equal(r.belowXs, true);
  await page.setViewportSize({ width: 1100, height: 800 });
  assert.equal(await page.evaluate(() => F5.above('lg')), true);
  await page.close();
});

test('menu: open and select fire f5:open and f5:select once', async () => {
  const { page, problems } = await open('docs/components.html');
  await page.evaluate(() => { window.log = []; F5.on('open close select', e => log.push([e.type, e.detail.component, e.detail.value])); });
  await page.click('#t-sort');
  await page.waitForSelector('#m-sort:popover-open');
  const item = page.locator('#m-sort .f5-menu__item').nth(1);
  const label = (await item.locator('.f5-menu__label').textContent()).trim();
  await item.click();
  await page.waitForTimeout(500);
  const log = await page.evaluate(() => log);
  assert.deepEqual(log.filter(l => l[0] === 'f5:select'), [['f5:select', 'menu', (await item.getAttribute('data-value')) || label]]);
  assert.equal(log.filter(l => l[0] === 'f5:open').length, 1);
  assert.equal(log.filter(l => l[0] === 'f5:close').length, 1);
  assert.match(await page.locator('#t-sort .f5-btn__label').textContent(), new RegExp(label, 'i'));
  assert.deepEqual(problems, []);
  await page.close();
});

test('table: sorting fires f5:sort and reorders rows; selection morphs the navbar once', async () => {
  const { page } = await open('docs/components.html');
  await page.evaluate(() => { window.log = []; F5.on('sort selectionchange navbar-state', e => log.push([e.type, e.detail.state ?? e.detail.direction ?? e.detail.count])); });
  const first = () => page.locator('#invoice-table tbody tr td:nth-child(2)').first().textContent();
  const th = page.locator('#invoice-table th[data-f5-sort]').first();
  await th.locator('button, [role=button]').first().click().catch(() => th.click());
  const a = await first();
  await th.locator('button, [role=button]').first().click().catch(() => th.click());
  const b = await first();
  assert.notEqual(a, b, 'order flips');
  await page.locator('#invoice-table tbody tr').first().locator('.f5-check, input[type=checkbox]').first().check();
  await page.waitForTimeout(100);
  const log = await page.evaluate(() => log);
  assert.equal(log.filter(l => l[0] === 'f5:sort').length, 2);
  assert.deepEqual(log.filter(l => l[0] === 'f5:navbar-state'), [['f5:navbar-state', 'is-bulk']]);
  await page.close();
});

test('dialogs: f5:open, cancelable f5:beforeclose, one f5:close', async () => {
  const { page, problems } = await open('docs/overlays.html');
  await page.evaluate(() => { window.log = []; F5.on('open beforeclose close', e => log.push([e.type, e.detail.component])); });
  await page.click('[data-f5-open="dlg-invite"]');
  await page.waitForSelector('#dlg-invite[open]');
  await page.evaluate(() => { window.block = F5.once('#dlg-invite', 'beforeclose', e => e.preventDefault()); });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#dlg-invite[open]').count(), 1, 'kept open');
  await page.keyboard.press('Escape');
  // the close animation can outlast a fixed wait on a slow runner (WebKit CI)
  await page.waitForFunction(() => log.some(l => l[0] === 'f5:close'), null, { timeout: 3000 }).catch(() => {});
  assert.equal(await page.locator('#dlg-invite[open]').count(), 0, 'closed');
  const log = await page.evaluate(() => log);
  assert.deepEqual(log, [['f5:open', 'dialog'], ['f5:beforeclose', 'dialog'], ['f5:beforeclose', 'dialog'], ['f5:close', 'dialog']]);
  assert.deepEqual(problems, []);
  await page.close();
});

test('toasts: at most three on screen, the rest queue', async () => {
  const { page } = await open('docs/behaviour.html');
  await page.evaluate(() => { for (let i = 0; i < 5; i++) F5.toast({ title: 'Toast ' + i, duration: 0, id: 't' + i }); });
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.f5-toast:not(.is-leaving)').count(), 3);
  await page.evaluate(() => F5.toast.dismissAll());
  await page.close();
});

test('unsaved changes: editing the form morphs the navbar into the save prompt', async () => {
  const { page } = await open('mockups/settings.html');
  const field = page.locator('#settings-form input[type=text], #settings-form input:not([type])').first();
  await field.fill('changed value');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.f5-navbar.is-dirty').count(), 1);
  await page.close();
});

const distFile = f => readFileSync(join(ROOT, 'dist', f), 'utf8').replaceAll('url("fonts/', 'url("/dist/fonts/');
const BUNDLES = {
  bundle: { css: () => distFile('framework5.css'), js: () => distFile('framework5.min.js') },
  // dist/framework5.core.css + every dist/components/ file, the way a page loading parts would.
  parts: { css: () => [distFile('framework5.core.min.css'), ...COMPONENT_SHEETS.map(n => distFile(`components/${n}.min.css`))].join('\n'),
    js: () => SCRIPTS.map(n => distFile(`components/${n}.min.js`)).join('\n;\n') },
};
for (const [name, files] of Object.entries(BUNDLES)) test(`dist/ (${name}) styles a page exactly like the sources`, async () => {
  const styles = async (useDist) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    if (useDist) {
      await page.route('**/framework5/framework5.css', r => r.fulfill({ contentType: 'text/css',
        body: files.css() }));
      await page.route(/\/framework5\/(?!framework5\.css)[\w]+\.(js|css)$/, r => r.request().url().endsWith('/events.js')
        ? r.fulfill({ contentType: 'text/javascript', body: files.js() })
        : r.fulfill({ contentType: 'text/javascript', body: '' }));
    }
    await page.goto(base + 'docs/components.html');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const out = await page.evaluate(() => [...document.querySelectorAll('body *')].slice(0, 1500).map(el => {
      const cs = getComputedStyle(el);
      return [el.tagName, cs.display, cs.borderRadius, cs.backgroundColor, cs.color, cs.fontFamily, cs.clipPath.slice(0, 60), cs.padding].join('|');
    }));
    await page.close();
    return out;
  };
  const [src, dist] = [await styles(false), await styles(true)];
  const diff = src.map((s, i) => (s === dist[i] ? null : `${i}: ${s}  vs  ${dist[i]}`)).filter(Boolean);
  assert.deepEqual(diff.slice(0, 5), []);
});

test('a page built only from the guide works like the real components (tests/fixtures/guide-example.html)', async () => {
  const { page, problems } = await open('tests/fixtures/guide-example.html');
  await page.evaluate(() => { window.log = []; F5.on('open close select navbar-state bulkaction', e => log.push(e.type + ':' + (e.detail.component || e.detail.state || e.detail.action))); });
  await page.click('#sort-btn');
  await page.waitForSelector('#sort-menu:popover-open');
  await page.click('#sort-menu .f5-menu__item >> nth=1');
  await page.click('#due-btn');
  await page.waitForSelector('#due-pop:popover-open');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  assert.equal(await page.inputValue('input[name=due]'), '2026-12-19');
  assert.equal(await page.locator('.f5-navbar.is-dirty').count(), 1, 'date change marks the form dirty');
  await page.click('button[type=reset]');
  await page.waitForTimeout(300);
  await page.locator('#invoices tbody tr').first().locator('.f5-check').check();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.f5-navbar.is-bulk').count(), 1);
  await page.click('[data-f5-bulk-action=archive]');
  await page.click('#invite-btn');
  await page.waitForSelector('#dlg-invite[open]');
  await page.click('#dlg-invite .f5-modal__foot [data-f5-close]');
  await page.waitForTimeout(500);
  await page.click('#copy-btn');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.f5-toast').count(), 1);
  const log = await page.evaluate(() => log);
  for (const e of ['f5:open:menu', 'f5:select:menu', 'f5:select:datepicker', 'f5:navbar-state:is-dirty', 'f5:navbar-state:is-bulk', 'f5:bulkaction:archive', 'f5:open:dialog', 'f5:close:dialog', 'f5:open:toast']) {
    assert.ok(log.includes(e), `${e} fired`);
  }
  assert.deepEqual(problems, []);
  await page.close();
});

test('"Built on Framework5" notice: on by default, top middle, off with data-f5-credit="off" or F5.credit(false)', async () => {
  const { page, problems } = await open('mockups/dashboard.html');
  const credit = () => page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement, '::before');
    return { content: cs.content, display: cs.display, left: parseFloat(cs.left), width: parseFloat(cs.width), top: parseFloat(cs.top), bg: cs.backgroundImage.slice(0, 30) };
  });
  const on = await credit();
  assert.match(on.content, /Built on/);
  assert.equal(on.display, 'flex');
  assert.ok(Math.abs(on.left - 640) < 1, 'centred');
  assert.match(on.bg, /^url\("data:image\/svg\+xml/);
  const mainTop = await page.evaluate(() => document.querySelector('main').getBoundingClientRect().top);
  assert.ok(mainTop >= on.top + 36, 'content starts below the notice');
  assert.equal(await page.evaluate(() => F5.credit()), true);
  await page.evaluate(() => F5.credit(false));
  assert.equal((await credit()).content, 'none');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.f5Credit), 'off');
  await page.evaluate(() => F5.credit(true));
  assert.match((await credit()).content, /Built on/);
  assert.deepEqual(problems, []);
  await page.close();
});

/* Browsers without CSS shape() (Safari before 18.4, older Firefox): simulate
   one by hiding shape() from the CSS, then check that shape.js redraws every
   carved outline exactly like the native one. */
async function openWithoutShape(path, { polyfill = true } = {}) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  const problems = [];
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  await page.route('**/*.css', async r => {
    const res = await r.fetch();
    const css = (await res.text())
      .replace(/var\(--f5-shape-(before|after), var\(--f5-shape\)\)/g, 'var(--f5-shape-$1)')
      .replace(/clip-path: var\(--f5-shape\)/g, 'clip-path: none')
      .replace(/@supports (not )?\(clip-path: shape\(/g, '@supports $1(clip-path: no-shape(');
    await r.fulfill({ response: res, body: css });
  });
  await page.route('**/*.html', async r => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('<html', polyfill ? '<html data-f5-shape-polyfill' : '<html') });
  });
  if (!polyfill) await page.route('**/shape.js', r => r.fulfill({ body: '', contentType: 'text/javascript' }));
  await page.goto(base + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return { page, problems };
}

/* pixels that differ clearly (any channel by more than 100, and not just a
   1px shift of an edge) between two PNGs */
async function countDiff(a, b) {
  const page = await browser.newPage();
  const n = await page.evaluate(async ([a, b]) => {
    const load = async (b64) => createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const [x, y] = await Promise.all([load(a), load(b)]);
    if (x.width !== y.width || x.height !== y.height) return `size ${x.width}x${x.height} vs ${y.width}x${y.height}`;
    const px = (img) => { const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0); return c.getImageData(0, 0, img.width, img.height).data; };
    const p = px(x), q = px(y), W = x.width, H = x.height;
    const near = (a, i, b, j) => Math.max(Math.abs(a[i] - b[j]), Math.abs(a[i + 1] - b[j + 1]), Math.abs(a[i + 2] - b[j + 2])) <= 100;
    // a pixel differs only if nothing within 1px in the other image matches it
    // (so anti-aliasing that differs between engines on an edge doesn't count)
    const unmatched = (a, b, X, Y) => {
      const i = (Y * W + X) * 4;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const XX = X + dx, YY = Y + dy;
        if (XX >= 0 && YY >= 0 && XX < W && YY < H && near(a, i, b, (YY * W + XX) * 4)) return false;
      }
      return true;
    };
    let n = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      if (!unmatched(p, q, X, Y) && !unmatched(q, p, X, Y)) continue;
      n++; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y);
    }
    return n ? `${n}px in ${x0},${y0}-${x1},${y1} of ${x.width}x${x.height}` : 0;
  }, [a.toString('base64'), b.toString('base64')]);
  await page.close();
  return n;
}

const CARVED = ['.f5-errorstate', '.f5-alert', '.f5-slider', '.f5-file', '.f5-quote', '.f5-accordion__item'];
for (const path of ['docs/components.html', 'docs/states.html', 'docs/content.html', 'docs/overlays.html']) {
  test(`${path}: without CSS shape(), shape.js draws the same outlines`, async () => {
    const shots = async (page) => {
      // Flat colours: page and every box black, carved layers white (body),
      // red (hairline) and green (shapes on the element itself), text, icons
      // and pieces with their own older fallback (masks) hidden. Only the
      // outlines are compared, not anti-aliasing of backgrounds or text.
      const C = CARVED.join(',');
      await page.addStyleTag({ content: `
        *, *::before, *::after { background: #000 !important; color: transparent !important; box-shadow: none !important;
          filter: none !important; border-color: #000 !important; outline: none !important; transition: none !important; animation: none !important; }
        html::before, [data-f5-bg]::before, [data-f5-grain]::after { display: none !important; }
        .f5-icon, img, svg, :is(${C}) :is(.f5-btn, .f5-announce, .f5-toast, .f5-pager, .f5-crumbs) { visibility: hidden !important; }
        :is(${C})::before { background: #fff !important; }
        :is(${C})::after { background: #f00 !important; }
        .f5-slider__fill, .f5-errorstate__icon { background: #0f0 !important; }` });
      await page.waitForTimeout(100);
      const out = [];
      for (const s of CARVED) {
        const loc = page.locator(s);
        for (let i = 0; i < Math.min(await loc.count(), 4); i++) {
          const el = loc.nth(i);
          if (!(await el.isVisible())) continue;
          await el.scrollIntoViewIfNeeded();
          out.push([`${s}[${i}]`, await el.screenshot({ animations: 'disabled' })]);
        }
      }
      return out;
    };
    const native = await open(path, { width: 1000, height: 900 });
    await native.page.waitForTimeout(300);
    const want = await shots(native.page);
    await native.page.close();
    const { page, problems } = await openWithoutShape(path);
    assert.equal(await page.evaluate(() => window.F5Shape.active()), true);
    const got = await shots(page);
    await page.close();
    assert.deepEqual(problems, []);
    assert.equal(got.length, want.length);
    const differ = [];
    for (let i = 0; i < got.length; i++) {
      const n = await countDiff(got[i][1], want[i][1]);
      // engines anti-alias path() and shape() edges a little differently (up
      // to about one edge row and column); a wrong arc or corner costs far more
      const [, w, h] = /of (\d+)x(\d+)/.exec(n || 'of 0x0').map(Number);
      if (n && !(parseInt(n) <= Math.max(40, w + h))) {
        differ.push(`${got[i][0]}: ${n}`);
        // both renders in the log, so a failure on CI can be looked at
        if (differ.length <= 2) console.log(`F5SHOT ${path} ${got[i][0]} native ${want[i][1].toString('base64')}\nF5SHOT ${path} ${got[i][0]} shapejs ${got[i][1].toString('base64')}`);
      }
    }
    assert.deepEqual(differ, [], 'outlines differ from native shape()');
  });
}

test('without CSS shape() or shape.js, carved shapes fall back to plain silhouettes', async () => {
  const { page, problems } = await openWithoutShape('docs/states.html', { polyfill: false });
  assert.deepEqual(problems, []);
  // the error state's backing must not cover its whole box (the old grey rectangle)
  const box = await page.evaluate(() => {
    const el = document.querySelector('.f5-errorstate:not(.f5-errorstate--warning)');
    const cs = getComputedStyle(el, '::before');
    return { top: parseFloat(cs.top), radius: parseFloat(cs.borderTopLeftRadius) };
  });
  assert.ok(box.top > 50 && box.radius > 10, JSON.stringify(box));
  await page.close();
});

test('layered build: Framework5 styles apply, and unlayered app CSS overrides them', async () => {
  const { page, problems } = await open('tests/fixtures/layered.html');
  assert.deepEqual(problems, []);
  const r = await page.evaluate(() => ({
    app: getComputedStyle(document.getElementById('chip')).color,
    plain: getComputedStyle(document.getElementById('plain')).color,
    radius: getComputedStyle(document.getElementById('chip')).borderTopLeftRadius,
    layered: [...document.styleSheets[0].cssRules].some(r => r.constructor.name === 'CSSLayerBlockRule' && r.name === 'framework5'),
  }));
  assert.equal(r.app, 'rgb(1, 2, 3)');
  assert.notEqual(r.plain, 'rgb(1, 2, 3)');
  assert.ok(parseFloat(r.radius) > 10, 'chip is still a pill');
  assert.ok(r.layered);
  await page.close();
});

// Phones (Andrew: nothing cut off on mobile). Touch emulation at 360 / 390 / 412.
const clippedText = () => {
  const out = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('pre, code, [hidden], dialog:not([open]), [popover]:not(:popover-open), .f5-visually-hidden, .sr-only')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || !el.clientWidth || /auto|scroll/.test(cs.overflowX)) continue;
    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (text && el.scrollWidth > el.clientWidth + 1 && (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis'))
    {
      // say how the text was laid out, so an engine-only failure can be read from the CI log
      const r = document.createRange(); r.selectNodeContents(el);
      const lines = new Set([...r.getClientRects()].map(q => Math.round(q.top))).size;
      const ink = r.getBoundingClientRect().width.toFixed(1);
      out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${el.textContent.trim().slice(0, 30)}" (${el.scrollWidth} > ${el.clientWidth}; text ${ink}px on ${lines} line(s), ${cs.fontFamily.split(',')[0]} ${cs.fontSize}, wrap ${cs.textWrap || cs.whiteSpace}, weight ${cs.fontWeight}; boxes ${[el.parentElement, el.parentElement?.parentElement].filter(Boolean).map(p => `${p.tagName.toLowerCase()} ${p.getBoundingClientRect().width.toFixed(1)}`).join(' in ')})`);
    }
  }
  return out;
};
for (const width of [360, 390, 412]) {
  test(`phones at ${width}px: no page scrolls sideways and no text is cut off`, async () => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true });
    const bad = [];
    for (const path of pages) {
      const page = await ctx.newPage();
      await page.goto(base + path, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) bad.push(`${path}: ${over}px wider than the screen (${await page.evaluate(overflowers)})`);
      for (const c of await page.evaluate(clippedText)) bad.push(`${path}: ${c}`);
      await page.close();
    }
    await ctx.close();
    assert.deepEqual(bad, []);
  });
}

test('phones: alert dialog buttons fit, long press shows a tooltip, popups stop above the navbar', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(base + 'docs/overlays.html');
  await page.evaluate(() => document.fonts.ready);
  await page.click('[data-f5-open="dlg-delete"]');
  await page.waitForTimeout(500);
  const cut = await page.evaluate(() => [...document.querySelectorAll('#dlg-delete .f5-btn')].filter(b => {
    const r = b.getBoundingClientRect(), d = b.closest('dialog').getBoundingClientRect();
    return b.scrollWidth > b.clientWidth + 1 || r.right > d.right + 0.5 || r.left < d.left - 0.5;
  }).map(b => b.textContent.trim()));
  assert.deepEqual(cut, []);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const host = page.locator('[data-f5-tooltip]').first();
  await host.scrollIntoViewIfNeeded();
  const box = await host.boundingBox();
  const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  // a real touch where the engine offers one (Chromium's CDP); elsewhere the
  // same touch pointer events, which is what overlays.js listens for
  const cdp = (process.env.F5_BROWSER || 'chromium') === 'chromium' ? await ctx.newCDPSession(page) : null;
  const touch = type => cdp
    ? cdp.send('Input.dispatchTouchEvent', { type: type === 'down' ? 'touchStart' : 'touchEnd', touchPoints: type === 'down' ? [pt] : [] })
    : page.evaluate(([type, pt]) => document.elementFromPoint(pt.x, pt.y).dispatchEvent(new PointerEvent('pointer' + type,
        { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, clientX: pt.x, clientY: pt.y })), [type, pt]);
  await touch('down');
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => !!document.querySelector('.f5-tip.is-shown')), true, 'tooltip shows on long press');
  await touch('up');
  await page.goto(base + 'docs/components.html');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#d-due').scrollIntoViewIfNeeded();
  await page.evaluate(() => { const r = document.querySelector('#d-due').getBoundingClientRect(); scrollBy(0, r.top - innerHeight + 260); });
  await page.click('#d-due');
  await page.waitForTimeout(500);
  const [menuBottom, navTop] = await page.evaluate(() => [
    Math.max(...[...document.querySelectorAll('.f5-menu')].filter(m => m.matches(':popover-open') || m.classList.contains('is-open')).map(m => m.getBoundingClientRect().bottom)),
    [...document.querySelectorAll('.f5-navbar')].find(n => getComputedStyle(n).position === 'fixed').getBoundingClientRect().top]);
  assert.ok(menuBottom <= navTop + 0.5 || menuBottom === -Infinity, `picker ends at ${menuBottom}, navbar starts at ${navTop}`);
  await ctx.close();
});

// Button hover melt (Andrew, Dec 15): circle and pill flow into one pill, the
// label slides toward the icon's side and the icon lands at the far end.
// The width never changes; leaving puts everything back.
const meltState = (page, sel) => page.evaluate(sel => {
  const b = document.querySelector(sel), r = b.getBoundingClientRect();
  const i = b.querySelector('.f5-btn__icon').getBoundingClientRect();
  const l = b.querySelector('.f5-btn__label').getBoundingClientRect();
  const g = b.querySelector('.f5-btn__icon .f5-icon').getBoundingClientRect();
  return { w: r.width, left: r.left, right: r.right, iconL: i.left, iconR: i.right, labelL: l.left, labelR: l.right, glyphL: g.left, glyphR: g.right,
    melt: parseFloat(getComputedStyle(b).getPropertyValue('--f5-melt')),
    line: parseFloat(getComputedStyle(b, '::after').opacity) };
}, sel);

test('button hover melt: leaving or coming back mid-way turns round from where it is, never resets', async () => {
  const { page, problems } = await open('tests/fixtures/motion.html', { width: 1000, height: 700 });
  const sel = '#ltr .f5-btn:nth-child(2)';
  const m = () => page.$eval(sel, el => +getComputedStyle(el).getPropertyValue('--f5-melt'));
  const box = await page.locator(sel).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(90);
  const a = await m();
  assert.ok(a > 0.05 && a < 0.95, `mid-way in (${a})`);
  await page.mouse.move(2, 2);
  const b = await m();
  await page.waitForTimeout(40);
  const c = await m();
  assert.ok(b > 0.05 && c > 0.02, `leaving starts from where it was, not from 0 (${a} -> ${b} -> ${c})`);
  assert.ok(c < b + 0.01, `and heads back (${b} -> ${c})`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const d = await m();
  await page.waitForTimeout(60);
  const e = await m();
  assert.ok(Math.abs(d - c) < 0.15 && e > d, `hovering again turns round from there (${c} -> ${d} -> ${e})`);
  await page.waitForTimeout(700);
  assert.equal(await m(), 1);
  assert.deepEqual(problems, []);
  await page.close();
});

test('button hover melt: circle and pill merge, label and icon end as one centred group, width unchanged, reverses on leave', async () => {
  const { page, problems } = await open('tests/fixtures/motion.html', { width: 1000, height: 700 });
  for (const [sel, iconTo] of [['#ltr .f5-btn:nth-child(2)', 'right'], ['#ltr .f5-btn--icon-end', 'left'],
                               ['#rtl .f5-btn:not(.f5-btn--icon-end)', 'left'], ['#rtl .f5-btn--icon-end', 'right']]) {
    const rest = await meltState(page, sel);
    assert.equal(rest.melt, 0);
    await page.hover(sel);
    await page.waitForTimeout(700);
    const on = await meltState(page, sel);
    assert.equal(on.melt, 1, `${sel} melts on hover`);
    assert.ok(Math.abs(on.w - rest.w) < 0.5, `${sel} keeps its width`);
    assert.ok(on.line < 0.01, `${sel}: the carve's hairline is gone`);
    // label + glyph, 8px apart, centred in the pill (Andrew: one group, not spaced out)
    const [a, z, gap] = iconTo === 'right' ? [on.labelL, on.glyphR, on.glyphL - on.labelR] : [on.glyphL, on.labelR, on.labelL - on.glyphR];
    assert.ok(Math.abs((a + z) / 2 - (on.left + on.right) / 2) < 1, `${sel}: group centred (${a}..${z} in ${on.left}..${on.right})`);
    assert.ok(Math.abs(gap - 8) < 1, `${sel}: label and icon 8px apart (${gap})`);
    if (iconTo === 'right') assert.ok(on.labelL < rest.labelL - 10, `${sel}: label moved left`);
    else assert.ok(on.labelR > rest.labelR + 10, `${sel}: label moved right`);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(700);
    assert.deepEqual(await meltState(page, sel), rest, `${sel} returns to rest`);
  }
  // menu triggers keep a plain hover: their menu melts out of the circle
  const t0 = await meltState(page, '#trigger');
  await page.hover('#trigger'); await page.waitForTimeout(600);
  const t1 = await meltState(page, '#trigger');
  assert.equal(t1.melt, 0); assert.equal(t1.iconL, t0.iconL);
  assert.deepEqual(problems, []);
  await page.close();
});

test('button hover melt: reduced motion merges colours without moving anything; touch never melts', async () => {
  const sel = '#ltr .f5-btn:nth-child(2)';
  const rm = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  let page = await rm.newPage();
  await page.goto(base + 'tests/fixtures/motion.html'); await page.evaluate(() => document.fonts.ready);
  const rest = await meltState(page, sel);
  await page.hover(sel); await page.waitForTimeout(100);
  const on = await meltState(page, sel);
  assert.equal(on.melt, 1);
  assert.equal(on.iconL, rest.iconL, 'icon stays'); assert.equal(on.labelL, rest.labelL, 'label stays');
  const ink = await page.evaluate(sel => getComputedStyle(document.querySelector(sel + ' .f5-btn__icon')).color, sel);
  assert.doesNotMatch(ink, /\/ 0\)|, 0\)$/, 'glyph stays visible');
  await rm.close();
  const touch = await browser.newContext({ viewport: { width: 400, height: 700 }, isMobile: true, hasTouch: true });
  page = await touch.newPage();
  await page.goto(base + 'tests/fixtures/motion.html'); await page.evaluate(() => document.fonts.ready);
  await page.tap(sel); await page.waitForTimeout(600);
  assert.equal((await meltState(page, sel)).melt, 0, 'a tap leaves the button at rest');
  await touch.close();
});

test('toast entrance: icon pops in, the pill grows from the centre, then the text; nothing stays applied', async () => {
  const { page, problems } = await open('tests/fixtures/motion.html', { width: 1000, height: 700 });
  const at = t => page.evaluate(t => {
    document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; });
    const out = {};
    for (const id of ['t1', 't2']) {
      const el = document.getElementById(id), r = el.getBoundingClientRect(), b = getComputedStyle(el, '::before');
      const icon = el.querySelector('.f5-toast__icon'), body = el.querySelector('.f5-toast__body');
      out[id] = { w: r.width, h: r.height, beforeW: parseFloat(b.width), scale: getComputedStyle(icon).scale,
        iconMid: icon.getBoundingClientRect().left + icon.getBoundingClientRect().width / 2 - r.left,
        text: parseFloat(getComputedStyle(body).opacity) };
    }
    const t3 = document.getElementById('t3');
    out.t3 = { clip: getComputedStyle(t3).clipPath, text: parseFloat(getComputedStyle(t3.firstElementChild).opacity) };
    return out;
  }, t);
  await page.evaluate(() => document.querySelectorAll('.f5-toast').forEach(t => t.replaceWith(t.cloneNode(true))));
  const s0 = await at(0);
  for (const id of ['t1', 't2']) {
    assert.equal(s0[id].scale, '0', `${id}: icon starts at scale 0`);
    assert.ok(Math.abs(s0[id].beforeW - s0[id].h) < 0.5, `${id}: pill starts as wide as the icon`);
    assert.ok(Math.abs(s0[id].iconMid - s0[id].w / 2) < 0.5, `${id}: icon starts in the middle`);
    assert.equal(s0[id].text, 0, `${id}: text hidden at first`);
  }
  assert.match(s0.t3.clip, /inset/);
  const s1 = await at(150);   // mid-growth (on the melt curve the pill opens fast, around 110-200ms)
  assert.ok(s1.t1.beforeW > s0.t1.beforeW + 10 && s1.t1.beforeW < s1.t1.w - 10, 'pill is growing');
  assert.equal(s1.t1.text, 0, 'text waits for the pill');
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
  const s2 = await at(0);
  for (const id of ['t1', 't2']) {
    assert.ok(Math.abs(s2[id].beforeW - s2[id].w) < 0.5, `${id}: full width`);
    assert.equal(s2[id].scale, '1'); assert.equal(s2[id].text, 1);
  }
  assert.equal(s2.t3.clip, 'none', 'no clip left on the toast (it would switch off the glass)');
  assert.equal(s2.t3.text, 1);
  assert.deepEqual(problems, []);
  await page.close();
});

test('toast entrance: F5.toast in reduced motion appears at once', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(base + 'tests/fixtures/motion.html'); await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(async () => {
    const t = F5.toast.success('Saved', 'All good.');
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const el = t.el || document.querySelector('.f5-toast-region .f5-toast');
    return { anims: el.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && a.effect.getTiming().duration > 1).length,
      open: getComputedStyle(el).getPropertyValue('--f5-toast-t').trim() };
  });
  assert.equal(r.anims, 0); assert.equal(r.open, '1');
  await ctx.close();
});

test('one-line alerts are carved pills (.is-line); taller ones keep the corner shape', async () => {
  const { page, problems } = await open('docs/states.html');
  await page.waitForTimeout(100);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.f5-alert')].map(a => ({
    line: a.classList.contains('is-line'),
    tall: a.getBoundingClientRect().height > a.querySelector('.f5-alert__icon').getBoundingClientRect().height + 1,
  })));
  assert.ok(rows.some(r => r.line), 'at least one one-line alert on the page');
  assert.ok(rows.every(r => r.line === !r.tall), 'is-line matches the box height');
  await page.setViewportSize({ width: 360, height: 800 });
  await page.waitForTimeout(150);
  const wrapped = await page.evaluate(() => [...document.querySelectorAll('.f5-alert')].every(a =>
    a.classList.contains('is-line') === (a.getBoundingClientRect().height <= a.querySelector('.f5-alert__icon').getBoundingClientRect().height + 1)));
  assert.ok(wrapped, 'rechecked after the text wraps');
  assert.deepEqual(problems, []);
  await page.close();
});
