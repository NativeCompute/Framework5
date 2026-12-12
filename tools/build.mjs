#!/usr/bin/env node
/* Framework5 — build the distributable into dist/.
     dist/framework5.css      every stylesheet in framework5.css order, one file
     dist/framework5.min.css  the same, minified
     dist/framework5.js       every script in load order, one file (defer it)
     dist/framework5.min.js   the same, minified
     dist/fonts/              self-hosted Urbanist, Questrial, Numans and
                              Material Symbols Rounded + their licences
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
export const SCRIPTS = ['events', 'framework5', 'menu', 'forms', 'overlays', 'table',
  'navigation', 'charts', 'toast', 'content'];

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

  // JS: each file is a self-contained IIFE; concatenate in load order.
  const js = SCRIPTS.map(n => `/* ---- ${n}.js ---- */\n` + readFileSync(join(SRC, n + '.js'), 'utf8').trim() + '\n').join('\n');
  writeFileSync(join(outDir, 'framework5.js'), `${banner}\n${js}`);
  const minJs = await build({ stdin: { contents: js, loader: 'js' }, minify: true, write: false, logLevel: 'warning' });
  writeFileSync(join(outDir, 'framework5.min.js'), `${banner}\n${minJs.outputFiles[0].text}`);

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
    for (const f of readdirSync(out)) {
      if (f === 'fonts') continue;
      const a = readFileSync(join(out, f));
      const p = join(ROOT, 'dist', f);
      if (!existsSync(p) || !a.equals(readFileSync(p))) diff.push(f);
    }
    rmSync(out, { recursive: true, force: true });
    if (diff.length) { console.error('dist/ is out of date: ' + diff.join(', ') + '. Run npm run build.'); process.exit(1); }
    console.log('dist/ is up to date');
  } else {
    for (const f of readdirSync(out)) if (f !== 'fonts') console.log(`dist/${f}  ${(readFileSync(join(out, f)).length / 1024).toFixed(1)} KB`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
