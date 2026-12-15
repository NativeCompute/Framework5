/* Static checks: no browser needed. node --test tests/static.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { SCRIPTS, COMPONENT_SHEETS } from '../tools/build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'framework5');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const ls = (dir, ext) => readdirSync(join(ROOT, dir)).filter(f => f.endsWith(ext)).map(f => join(dir, f));
const cssFiles = ls('framework5', '.css');
const jsFiles = ls('framework5', '.js');
const pages = [...ls('docs', '.html'), ...ls('mockups', '.html')];
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
// Markup that is shown as an example (code blocks, escaped HTML, template strings) isn't loaded.
const liveMarkup = s => s.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|`[^`]*`/g, '').replace(/&lt;[\s\S]*?&gt;/g, '');

const tokens = read('framework5/tokens.css');
const BREAKPOINTS = Object.fromEntries([...tokens.matchAll(/--f5-bp-(\w+):\s*(\d+)px/g)].map(m => [m[1], +m[2]]));

test('breakpoint tokens exist and ascend', () => {
  assert.deepEqual(Object.keys(BREAKPOINTS), ['xs', 'sm', 'md', 'lg', 'xl']);
  const v = Object.values(BREAKPOINTS);
  assert.deepEqual([...v].sort((a, b) => a - b), v);
});

test('every media query width is a breakpoint token', () => {
  const allowed = new Set(Object.values(BREAKPOINTS).flatMap(v => [`max-width: ${v}px`, `min-width: ${v + 1}px`]));
  const bad = [];
  for (const f of cssFiles) {
    for (const m of stripComments(read(f)).matchAll(/\((m(?:in|ax)-width:\s*\d+px)\)/g)) {
      if (!allowed.has(m[1].replace(/\s+/, ' '))) bad.push(`${f}: ${m[1]}`);
    }
  }
  for (const f of jsFiles) {
    for (const m of read(f).matchAll(/matchMedia\(['"`]\((m(?:in|ax)-width:\s*\d+px)\)/g)) {
      if (!allowed.has(m[1].replace(/\s+/, ' '))) bad.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual(bad, [], 'use a --f5-bp-* value (max-width: N) or (min-width: N+1)');
});

test('events.js fallback breakpoints match tokens.css', () => {
  const m = read('framework5/events.js').match(/const BP = (\{[^}]+\})/);
  assert.deepEqual({ ...vm.runInNewContext('(' + m[1] + ')') }, BREAKPOINTS);
});

test('nothing loads from a third-party host', () => {
  const hits = [];
  const files = [...cssFiles, ...jsFiles, ...pages, 'framework5/fonts/fonts.css'];
  for (const f of files) {
    const s = f.endsWith('.html') ? liveMarkup(read(f)) : stripComments(read(f));
    for (const m of s.matchAll(/(?:src|href)=["'](https?:)?\/\/[^"']+|url\(["']?(?:https?:)?\/\/[^)"']+|@import\s+url\(["']?https?:[^)]+/g)) {
      hits.push(`${f}: ${m[0]}`);
    }
    if (/fonts\.(googleapis|gstatic)\.com/.test(s)) hits.push(`${f}: Google Fonts`);
  }
  assert.deepEqual(hits, []);
});

test('self-hosted fonts are present with their licences', () => {
  const css = read('framework5/fonts/fonts.css');
  for (const fam of ['Urbanist', 'Questrial', 'Numans', 'Material Symbols Rounded']) assert.match(css, new RegExp(`font-family: '${fam}'`));
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(join(SRC, 'fonts', m[1])), m[1]);
  for (const l of ['OFL-Urbanist.txt', 'OFL-Questrial.txt', 'OFL-Numans.txt', 'LICENSE-MaterialSymbols.txt']) assert.ok(existsSync(join(SRC, 'fonts', l)), l);
});

test('framework5.css imports every stylesheet exactly once, fonts and tokens first', () => {
  const imports = [...read('framework5/framework5.css').matchAll(/@import url\("([^"]+)"\)/g)].map(m => m[1]);
  assert.equal(imports[0], 'fonts/fonts.css');
  assert.equal(imports[1], 'tokens.css');
  assert.equal(new Set(imports).size, imports.length);
  const expected = cssFiles.map(f => f.split('/').pop()).filter(f => f !== 'framework5.css').sort();
  assert.deepEqual(imports.slice(1).sort(), expected);
});

test('the bundle includes every script, events.js first', () => {
  assert.equal(SCRIPTS[0], 'events');
  assert.deepEqual([...SCRIPTS].sort(), jsFiles.map(f => f.split('/').pop().replace('.js', '')).sort());
});

test('every script parses', () => {
  for (const f of jsFiles) assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f);
});

test('pages load events.js first and scripts in bundle order', () => {
  for (const p of pages) {
    const names = [...read(p).matchAll(/<script src="\.\.\/framework5\/(\w+)\.js"/g)].map(m => m[1]);
    if (!names.length) continue;
    assert.equal(names[0], 'events', p);
    const idx = names.map(n => SCRIPTS.indexOf(n));
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b), `${p}: ${names.join(', ')}`);
  }
});

test('local links in pages point at files that exist', () => {
  const missing = [];
  for (const p of pages) {
    for (const m of liveMarkup(read(p)).matchAll(/(?:src|href)="([^"#?:]+)(?:[#?][^"]*)?"/g)) {
      const target = resolve(ROOT, dirname(p), m[1]);
      if (m[1] && !existsSync(target)) missing.push(`${p}: ${m[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('custom properties used without a fallback are defined somewhere', () => {
  const all = [...cssFiles, ...jsFiles].map(read).join('\n');
  const defined = new Set([...all.matchAll(/(--f5-[\w-]+)\s*:/g)].map(m => m[1]));
  for (const m of all.matchAll(/setProperty\(['"](--f5-[\w-]+)/g)) defined.add(m[1]);
  const missing = new Set();
  for (const f of cssFiles) {
    for (const m of stripComments(read(f)).matchAll(/var\((--f5-[\w-]+)\s*\)/g)) if (!defined.has(m[1])) missing.add(`${f}: ${m[1]}`);
  }
  assert.deepEqual([...missing], []);
});

test('dist/ matches the sources (run npm run build)', () => {
  execFileSync(process.execPath, [join(ROOT, 'tools/build.mjs'), '--check'], { stdio: 'pipe' });
});

test('package.json: every export points at a file that npm publishes', () => {
  const pkg = JSON.parse(read('package.json'));
  const packed = new Set(JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' }))[0].files.map(f => f.path));
  const bad = [];
  const targets = Object.values(pkg.exports).flatMap(t => typeof t === 'string' ? [t] : Object.values(t));
  for (const t of [...targets, './' + pkg.main, './' + pkg.style]) {
    const rel = t.replace(/^\.\//, '');
    if (rel.includes('*')) {
      const re = new RegExp('^' + rel.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace('*', '.+') + '$');
      if (![...packed].some(f => re.test(f))) bad.push(`${t}: matches nothing published`);
    } else if (!packed.has(rel)) bad.push(`${t}: not published`);
  }
  for (const n of COMPONENT_SHEETS) if (!packed.has(`dist/components/${n}.css`)) bad.push(`dist/components/${n}.css missing`);
  for (const n of SCRIPTS) if (!packed.has(`dist/components/${n}.js`)) bad.push(`dist/components/${n}.js missing`);
  for (const f of ['dist/framework5.core.css', 'dist/fonts/urbanist-latin.woff2', 'dist/fonts/OFL-Urbanist.txt', 'README.md']) if (!packed.has(f)) bad.push(`${f} missing`);
  assert.deepEqual(bad, []);
  assert.ok(!pkg.private, 'publishable');
});

test('dist/framework5.core.css keeps the "Built on Framework5" notice on by default', () => {
  const core = read('dist/framework5.core.css');
  assert.match(core, /html:not\(\[data-f5-credit=off\]\)::before/);
  assert.match(core, /Built on/);
});

test('links in the guide point at files and headings that exist', () => {
  const slug = h => h.trim().toLowerCase().replace(/<[^>]+>/g, '').replace(/[`*_]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
  const anchorsOf = file => new Set(readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '')
    .split('\n').filter(l => /^#{1,6} /.test(l)).map(l => slug(l.replace(/^#+ /, ''))));
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.md') ? [join(d, e.name)] : []);
  const bad = [];
  for (const file of walk(join(ROOT, 'docs/guide'))) {
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const href = m[1];
      if (/^(https?:|mailto:)/.test(href)) continue;
      const [path, hash] = href.split('#');
      const target = path ? resolve(dirname(file), path) : file;
      if (!existsSync(target)) { bad.push(`${file.slice(ROOT.length + 1)}: ${href}`); continue; }
      if (hash && target.endsWith('.md') && !anchorsOf(target).has(hash)) bad.push(`${file.slice(ROOT.length + 1)}: ${href} (no heading)`);
    }
  }
  assert.deepEqual(bad, []);
});

test('every class and token named in the guide exists in the framework', () => {
  const src = [...cssFiles, ...jsFiles].map(read).join('\n');
  const classes = new Set([...src.matchAll(/[.'" ](f5-[\w-]+)/g)].map(m => m[1]));
  const tokens = new Set([...src.matchAll(/(--f5-[\w-]+)/g)].map(m => m[1]));
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.md') ? [join(d, e.name)] : []);
  const bad = [];
  for (const file of [...walk(join(ROOT, 'docs/guide')), join(ROOT, 'AGENTS.md')].filter(existsSync)) {
    const t = readFileSync(file, 'utf8');
    const used = new Set([...t.matchAll(/\.(f5-[a-z0-9_-]*[a-z0-9])/g)].map(m => m[1]));
    for (const m of t.matchAll(/class="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) if (c.startsWith('f5-')) used.add(c);
    for (const c of used) if (!classes.has(c)) bad.push(`${file.slice(ROOT.length + 1)}: .${c}`);
    for (const m of t.matchAll(/(--f5-[a-z0-9-]*[a-z0-9])\b/g)) {
      if (!tokens.has(m[1]) && !/^--f5-(space|fs|bp|carve|radius|z|glass|fw|widget-band|widget-foot|chart-n)$/.test(m[1])) bad.push(`${file.slice(ROOT.length + 1)}: ${m[1]}`);
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('every carved outline keeps its shape in --f5-shape for shape.js', () => {
  const bad = [];
  for (const f of readdirSync(join(ROOT, 'framework5')).filter(f => f.endsWith('.css'))) {
    const css = read(`framework5/${f}`).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/clip-path:\s*shape\(/g)) {
      if (!/@supports[^{]*$/.test(css.slice(css.lastIndexOf('\n', m.index), m.index))) bad.push(`${f}: bare clip-path: shape()`);
    }
    for (const m of css.matchAll(/--f5-shape:\s*shape\(/g)) {
      const rest = css.slice(m.index, css.indexOf('}', m.index));
      if (!/clip-path:\s*var\(--f5-shape(-before|-after)?\b/.test(rest)) bad.push(`${f}: --f5-shape without its clip-path`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F5.version matches package.json', () => {
  const v = JSON.parse(read('package.json')).version;
  assert.match(read('framework5/events.js'), new RegExp(`version: '${v.replace(/\./g, '\\.')}'`));
});
