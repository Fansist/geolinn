#!/usr/bin/env node
// Writes the parts of index.html that name the game's files, each with a hash
// of its contents in the address. A changed file gets a new address, so
// players never mix files of two versions, and unchanged ones aren't fetched
// again. Run it after changing any script, style, data or translation:
//   node tools/build-shell.mjs          (tools/test-core.mjs checks it's up to date)

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Asked for at once, next to the scripts of the first screen.
const FIRST_DATA = ['data/countries.json', 'data/states.json', 'data/prompts.json', 'data/outlines.json'];
// Folders of many small files, fetched one at a time: one version for all.
const FOLDERS = ['data/more/', 'data/empires/', 'img/flags/'];

const hash = (contents) => createHash('sha256').update(contents).digest('base64url').slice(0, 8);

/** The scripts js/app.js needs before its first line runs, in the order they are met. */
export function importsOf(root, entry = 'js/app.js') {
  const met = new Set();
  const queue = [entry];
  while (queue.length) {
    const f = queue.shift();
    if (met.has(f)) continue;
    met.add(f);
    const code = fs.readFileSync(path.join(root, f), 'utf8');
    for (const x of code.matchAll(/^(?:import|export)\s[^;]*?from\s+'(\.[^']+)'/gm)) queue.push(path.posix.join(path.posix.dirname(f), x[1]));
  }
  met.delete(entry);
  return [...met];
}

/** index.html and css/style.css as they should be for the files in `root`. */
export function buildShell(root) {
  const read = (f) => fs.readFileSync(path.join(root, f));
  const list = (dir, ext) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => `${dir}/${f}`);
  const versions = {};
  versions['css/contours.svg'] = hash(read('css/contours.svg'));
  const css = read('css/style.css').toString().replace(/contours\.svg(\?v=[\w-]+)?'/g, `contours.svg?v=${versions['css/contours.svg']}'`);
  versions['css/style.css'] = hash(css);
  versions['js/app.js'] = hash(read('js/app.js'));
  for (const f of [...list('data', '.json'), ...list('lang', '.json')]) versions[f] = hash(read(f));
  for (const dir of FOLDERS) {
    const all = createHash('sha256');
    for (const f of fs.readdirSync(path.join(root, dir)).sort()) all.update(f).update(read(dir + f));
    versions[dir] = all.digest('base64url').slice(0, 8);
  }
  const scripts = {};
  for (const f of list('js', '.js')) if (f !== 'js/app.js') scripts[`./${f}`] = `./${f}?v=${hash(read(f))}`;
  const first = importsOf(root).map((f) => scripts[`./${f}`].slice(2));
  const at = (f) => `${f}?v=${versions[f]}`;

  const build = hash(JSON.stringify([versions, scripts]));
  const names = `
  <meta name="build" content="${build}">
  <script type="importmap">${JSON.stringify({ imports: scripts })}</script>
  <script type="application/json" id="versions">${JSON.stringify(versions)}</script>
  `;
  const files = `
  <link rel="stylesheet" href="${at('css/style.css')}">
${first.map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n')}
${FIRST_DATA.map((f) => `  <link rel="preload" as="fetch" crossorigin href="${at(f)}">`).join('\n')}
  <script type="module" src="${at('js/app.js')}"></script>
  `;
  let html = read('index.html').toString();
  for (const [name, text] of [['names', names], ['files', files]]) {
    const part = new RegExp(`(<!-- build-shell: ${name} -->)[^]*?(<!-- /build-shell -->)`);
    if (!part.test(html)) throw new Error(`index.html has no "build-shell: ${name}" part`);
    html = html.replace(part, (_, open, close) => open + text + close);
  }
  return { html, css, build };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { html, css, build } = buildShell(root);
  fs.writeFileSync(path.join(root, 'css/style.css'), css);
  fs.writeFileSync(path.join(root, 'index.html'), html);
  console.log(`build ${build}: index.html ${(html.length / 1024).toFixed(1)} KB`);
}
