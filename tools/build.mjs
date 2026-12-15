#!/usr/bin/env node
/* Framework5 — build the distributable into dist/.
     dist/framework5.css      every stylesheet in framework5.css order, one file
     dist/framework5.min.css  the same, minified
     dist/framework5.layered.css (+ .min.css)
                              the same inside @layer framework5 { … }
     dist/framework5.js       every script in load order, one file (defer it)
     dist/framework5.min.js   the same, minified
     dist/fonts/              self-hosted Urbanist, Questrial, Numans and
                              Material Symbols Rounded + their licences
     dist/framework5.core.css fonts, tokens, base and the credit notice: the part
                              every page needs when loading components one by one
     dist/components/<name>.css, .min.css, .js, .min.js
                              one file per stylesheet / script, for loading only
                              what a page uses (link core first, then these in
                              framework5.css order; scripts in SCRIPTS order)
     dist/framework5-<version>.zip is not made here: zip dist/ if you need it.
   Usage: npm run build   (node tools/build.mjs [--check] to verify dist/ is current) */
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'framework5');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

// Script load order (docs/SPEC.md "Behaviour"): events.js first.
export const SCRIPTS = ['events', 'shape', 'framework5', 'menu', 'forms', 'overlays', 'table',
  'navigation', 'charts', 'toast', 'content'];

// Stylesheet order, read from framework5.css. Core = what every page needs.
export const SHEETS = [...readFileSync(join(SRC, 'framework5.css'), 'utf8')
  .matchAll(/@import url\("([\w/-]+)\.css"\)/g)].map(m => m[1]);
export const CORE = ['fonts/fonts', 'tokens', 'base', 'credit'];
export const COMPONENT_SHEETS = SHEETS.filter(n => !CORE.includes(n));

const banner = `/*! Framework5 v${pkg.version} | github.com/NativeCompute/Framework5 | fonts: OFL-1.1 / Apache-2.0 (see fonts/) */`;

export async function bundle(outDir) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  // CSS: esbuild follows @import in order; fonts are copied as-is, not inlined.
  const css = await build({
    entryPoints: [join(SRC, 'framework5.css')], bundle: true, write: false,
    loader: { '.woff2': 'empty' }, external: ['*.woff2'], logLevel: 'warning',
    legalComments: 'none', charset: 'utf8',
  });
  let text = css.outputFiles[0].text.replace(/url\("?(?:\.\/)?(?:fonts\/)?([\w-]+\.woff2)"?\)/g, 'url("fonts/$1")');
  writeFileSync(join(outDir, 'framework5.css'), `${banner}\n${text}`);
  const min = await build({ stdin: { contents: text, loader: 'css' }, minify: true, write: false, logLevel: 'warning' });
  writeFileSync(join(outDir, 'framework5.min.css'), `${banner}\n${min.outputFiles[0].text}`);
  // The same inside one cascade layer, so an app's own unlayered CSS (or a
  // later layer, e.g. Tailwind's utilities) wins without !important.
  writeFileSync(join(outDir, 'framework5.layered.css'), `${banner}\n@layer framework5 {\n${text}}\n`);
  const minL = await build({ stdin: { contents: `@layer framework5{${text}}`, loader: 'css' }, minify: true, write: false, logLevel: 'warning' });
  writeFileSync(join(outDir, 'framework5.layered.min.css'), `${banner}\n${minL.outputFiles[0].text}`);

  // Core + one file per component, for pages that load only what they use.
  const cssOf = async (entry, minify = false) => (await build({
    stdin: { contents: entry, loader: 'css', resolveDir: SRC }, bundle: true, minify, write: false,
    external: ['*.woff2'], logLevel: 'warning', legalComments: 'none', charset: 'utf8',
  })).outputFiles[0].text.replace(/url\("?(?:\.\/)?(?:fonts\/)?([\w-]+\.woff2)"?\)/g, 'url("fonts/$1")');
  const core = CORE.map(n => `@import url("./${n}.css");`).join('\n');
  writeFileSync(join(outDir, 'framework5.core.css'), `${banner}\n${await cssOf(core)}`);
  writeFileSync(join(outDir, 'framework5.core.min.css'), `${banner}\n${await cssOf(core, true)}`);
  mkdirSync(join(outDir, 'components'));
  for (const n of COMPONENT_SHEETS) {
    const one = `@import url("./${n}.css");`;
    writeFileSync(join(outDir, 'components', n + '.css'), `${banner}\n${await cssOf(one)}`);
    writeFileSync(join(outDir, 'components', n + '.min.css'), `${banner}\n${await cssOf(one, true)}`);
  }

  // JS: each file is a self-contained IIFE; concatenate in load order.
  const js = SCRIPTS.map(n => `/* ---- ${n}.js ---- */\n` + readFileSync(join(SRC, n + '.js'), 'utf8').trim() + '\n').join('\n');
  writeFileSync(join(outDir, 'framework5.js'), `${banner}\n${js}`);
  const minJs = await build({ stdin: { contents: js, loader: 'js' }, minify: true, write: false, logLevel: 'warning' });
  writeFileSync(join(outDir, 'framework5.min.js'), `${banner}\n${minJs.outputFiles[0].text}`);
  for (const n of SCRIPTS) {
    const src = readFileSync(join(SRC, n + '.js'), 'utf8').trim() + '\n';
    writeFileSync(join(outDir, 'components', n + '.js'), `${banner}\n${src}`);
    const m = await build({ stdin: { contents: src, loader: 'js' }, minify: true, write: false, logLevel: 'warning' });
    writeFileSync(join(outDir, 'components', n + '.min.js'), `${banner}\n${m.outputFiles[0].text}`);
  }

  mkdirSync(join(outDir, 'fonts'));
  for (const f of readdirSync(join(SRC, 'fonts'))) {
    if (!f.endsWith('.css')) cpSync(join(SRC, 'fonts', f), join(outDir, 'fonts', f));
  }
}

async function main() {
  const check = process.argv.includes('--check');
  const out = check ? join(ROOT, '.dist-check') : join(ROOT, 'dist');
  await bundle(out);
  if (check) {
    const diff = [];
    const files = d => readdirSync(join(out, d), { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? (e.name === 'fonts' ? [] : files(join(d, e.name))) : [join(d, e.name)]);
    const built = new Set(files(''));
    for (const f of built) {
      const p = join(ROOT, 'dist', f);
      if (!existsSync(p) || !readFileSync(join(out, f)).equals(readFileSync(p))) diff.push(f);
    }
    if (existsSync(join(ROOT, 'dist', 'components'))) {
      for (const f of readdirSync(join(ROOT, 'dist', 'components'))) if (!built.has(join('components', f))) diff.push(join('components', f) + ' (stale)');
    }
    rmSync(out, { recursive: true, force: true });
    if (diff.length) { console.error('dist/ is out of date: ' + diff.join(', ') + '. Run npm run build.'); process.exit(1); }
    console.log('dist/ is up to date');
  } else {
    for (const f of readdirSync(out)) if (f !== 'fonts' && f !== 'components') console.log(`dist/${f}  ${(readFileSync(join(out, f)).length / 1024).toFixed(1)} KB`);
    console.log(`dist/components/  ${readdirSync(join(out, 'components')).length} files`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
