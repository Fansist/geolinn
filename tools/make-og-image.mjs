// Draws og-image.png, the picture shown when a Geolinn link is shared.
// Serve the repository first (python3 -m http.server 8000), then:
//   node tools/make-og-image.mjs [http://localhost:8000]
// Needs Playwright with Chromium (a local install, or a global one on NODE_PATH).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
}

const base = process.argv[2] || 'http://localhost:8000';
const out = fileURLToPath(new URL('../og-image.png', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(`${base}/tools/og-image.html`);
await page.waitForSelector('body[data-ready="1"]');
await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log(`wrote ${out}`);
