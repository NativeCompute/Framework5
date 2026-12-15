#!/usr/bin/env node
/* Framework5 — build a small icon font with only the icons your site uses.

   The bundled Material Symbols Rounded font holds every icon (about 3 MB).
   This finds the icon names in your files, adds the ones Framework5's own
   scripts and styles use, asks Google Fonts for a font with just those
   (`icon_names=`), and saves it, plus a stylesheet to load after Framework5:

     npx framework5-icons src/ --out static/fonts
     npx framework5-icons --icons home,search,settings --out public/fonts

   Writes <out>/material-symbols-rounded-subset.woff2 and
   <out>/framework5-icons.css (an @font-face for the same family; being later,
   it replaces the full font). Only the build machine talks to Google; the
   site serves the file itself. Run it again when you add icons.

   Found in: elements with class "f5-icon" or "material-symbols-rounded"
   (<span class="f5-icon">name</span>), data-f5-toast-icon="name",
   icon: 'name' in scripts. Files: .html .svelte .vue .jsx .tsx .js .ts .md */
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';

// Icons Framework5 itself draws (scripts, CSS content, toasts, pickers, upload rows…)
export const FRAMEWORK_ICONS = ['arrow_upward', 'bolt', 'calendar_month', 'cancel', 'check', 'check_circle',
  'chevron_left', 'chevron_right', 'close', 'content_copy', 'delete', 'description', 'done', 'error',
  'expand_more', 'folder_zip', 'image', 'info', 'movie', 'music_note', 'picture_as_pdf', 'play_arrow',
  'progress_activity', 'schedule', 'search', 'search_off', 'table_chart', 'unfold_more', 'upload', 'warning'];

const EXT = new Set(['.html', '.svelte', '.vue', '.jsx', '.tsx', '.js', '.ts', '.mjs', '.md']);
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.svelte-kit', '.next']);
const PATTERNS = [
  /class(?:Name)?=["'{][^"'}]*\b(?:f5-icon|material-symbols-rounded)\b[^>]*>\s*([a-z0-9_]+)\s*</g,
  /data-f5-toast-icon=["']([a-z0-9_]+)["']/g,
  /\bicon\s*:\s*["']([a-z0-9_]+)["']/g,
];

export function findIcons(text) {
  const out = new Set();
  for (const re of PATTERNS) for (const m of text.matchAll(re)) out.add(m[1]);
  return out;
}

function walk(path, files) {
  const st = statSync(path);
  if (st.isDirectory()) {
    for (const n of readdirSync(path)) if (!SKIP.has(n)) walk(join(path, n), files);
  } else if (EXT.has(extname(path))) files.push(path);
  return files;
}

async function main(argv) {
  let out = '.', extra = [];
  const paths = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out = argv[++i];
    else if (argv[i] === '--icons') extra.push(...argv[++i].split(',').map(s => s.trim()).filter(Boolean));
    else if (argv[i] === '-h' || argv[i] === '--help') {
      console.log('usage: framework5-icons [dirs or files…] [--icons a,b,c] [--out dir]'); return;
    } else paths.push(argv[i]);
  }
  const names = new Set([...FRAMEWORK_ICONS, ...extra]);
  for (const p of paths) for (const f of walk(resolve(p), [])) findIcons(readFileSync(f, 'utf8')).forEach(n => names.add(n));
  const list = [...names].sort();
  const api = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..700,0..1,0'
    + '&icon_names=' + list.join(',') + '&display=block';
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
  const css = await (await fetch(api, { headers: { 'user-agent': ua } })).text();
  const url = /url\((https:[^)]+)\)/.exec(css)?.[1];
  if (!url) throw new Error('Google Fonts did not return a font:\n' + css.slice(0, 400));
  const font = Buffer.from(await (await fetch(url)).arrayBuffer());
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'material-symbols-rounded-subset.woff2'), font);
  writeFileSync(join(out, 'framework5-icons.css'), `/* ${list.length} icons, made by framework5-icons. Load after Framework5's CSS. */
@font-face {
  font-family: 'Material Symbols Rounded';
  font-style: normal;
  font-weight: 400 700;
  font-display: block;
  src: url(material-symbols-rounded-subset.woff2) format('woff2');
}
`);
  console.log(`${list.length} icons, ${(font.length / 1024).toFixed(1)} KB -> ${join(out, 'material-symbols-rounded-subset.woff2')}`);
  console.log(list.join(' '));
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('framework5-icons')) {
  main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
}
