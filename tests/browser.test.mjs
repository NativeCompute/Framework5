/* Browser checks with Playwright (Chromium). node --test tests/browser.test.mjs
   Serves the repo on a local port; every page must load without errors and
   without touching another host, and the event API must behave as documented. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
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
  browser = await chromium.launch();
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

for (const path of pages.filter(p => p.startsWith('mockups/'))) {
  test(`${path} has no horizontal overflow at 375px`, async () => {
    const { page } = await open(path, { width: 375, height: 812 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `page is ${over}px wider than the viewport`);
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
  await page.waitForTimeout(600);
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

// Phones (Andrew: nothing cut off on mobile). Touch emulation at 360 / 390 / 412.
const clippedText = () => {
  const out = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('pre, code, [hidden], dialog:not([open]), [popover]:not(:popover-open), .f5-visually-hidden, .sr-only')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || !el.clientWidth || /auto|scroll/.test(cs.overflowX)) continue;
    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (text && el.scrollWidth > el.clientWidth + 1 && (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis'))
      out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${el.textContent.trim().slice(0, 30)}"`);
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
      if (over > 0) bad.push(`${path}: ${over}px wider than the screen`);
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
  const cdp = await ctx.newCDPSession(page);
  const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => !!document.querySelector('.f5-tip.is-shown')), true, 'tooltip shows on long press');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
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
