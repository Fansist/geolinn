// Where the game's files are. index.html lists a version for each: its
// contents, hashed by tools/build-shell.mjs. The version goes in the address,
// so a file that changes gets a new address, and one that doesn't can be kept
// for good (sw.js).

const listed = globalThis.document?.getElementById('versions');
const versions = listed ? JSON.parse(listed.textContent) : {};

/** The address of a file, e.g. fileUrl('data/world.json'). Folders of many small files share a version. */
export function fileUrl(path) {
  const own = versions[path];
  const shared = own ? null : versions[path.slice(0, path.lastIndexOf('/') + 1)];
  return new URL(`../${path}${own ? `?v=${own}` : shared ? `?v=${shared}&part` : ''}`, import.meta.url).href;
}

/** The version of the whole page: another one means that something changed. */
export const build = () => document.querySelector('meta[name="build"]')?.content || '';

/** Every file that playing in one language needs, for keeping them on the device. */
export function everyFile(lang) {
  const scripts = JSON.parse(document.querySelector('script[type="importmap"]')?.textContent || '{"imports":{}}').imports;
  const own = Object.keys(versions).filter((f) => !f.endsWith('/') && (!f.startsWith('lang/') || f.startsWith(`lang/${lang}`)));
  return [...Object.values(scripts).map((f) => new URL(f, document.baseURI).href), ...own.map(fileUrl)];
}
