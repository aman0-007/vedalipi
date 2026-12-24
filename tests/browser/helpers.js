import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before } from 'node:test';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

export const EDITOR = '#sanskritEditor';
export { devices };

/** Serve the app on a free port; `overrides` maps a path to replacement content */
export async function serve(overrides = new Map()) {
  const server = createServer(async (req, res) => {
    let path = normalize(new URL(req.url, 'http://x').pathname);
    if (path === '/') path = '/index.html';
    try {
      const body = overrides.get(path) ?? await readFile(join(ROOT, path));
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'text/plain' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    close: () => { server.closeAllConnections(); server.close(); }
  };
}

/** Shared browser and server for one test file */
export function setup() {
  const ctx = {};
  before(async () => {
    ctx.server = await serve();
    ctx.browser = await chromium.launch();
  });
  after(async () => {
    await ctx.browser?.close();
    ctx.server?.close();
  });
  ctx.open = async ({ initScript, ...options } = {}) => {
    const context = await ctx.browser.newContext({ serviceWorkers: 'block', ...options });
    await context.addInitScript(() => {
      try { localStorage.setItem('vedalipi_guide_seen', 'true'); } catch { /* blocked on purpose */ }
    });
    if (initScript) await context.addInitScript(initScript);
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (err) => page.errors.push(err.message));
    await page.goto(ctx.server.url);
    await page.waitForFunction(() => window.__phoneticSuggester);
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    return page;
  };
  return ctx;
}

export const value = (page) => page.$eval(EDITOR, (el) => el.value);

/** Replace the text and put the caret at the end */
export const setText = (page, text) => page.evaluate((t) => {
  const editor = window.__sanskritEditor;
  editor.setText(t);
  editor.focus();
  editor.textarea.setSelectionRange(t.length, t.length);
}, text);
