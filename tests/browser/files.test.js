import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setup, serve, setText, value, EDITOR } from './helpers.js';

const app = setup();

const collectDialogs = (page) => {
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.type()); d.accept(); });
  return dialogs;
};

test('unsaved work survives an immediate reload', async () => {
  const page = await app.open();
  await setText(page, 'अ॒ग्निमी॑ळे');
  await page.click(EDITOR);
  await page.keyboard.press('Control+End');
  await page.keyboard.type('123');
  const dialogs = collectDialogs(page);
  await page.reload();
  assert.deepEqual(dialogs, []);
  assert.equal(await value(page), 'अ॒ग्निमी॑ळे123');
  assert.match(await page.textContent('#saveStatusBadge'), /Unsaved/);
});

test('warns before losing work that the browser could not store', async () => {
  const page = await app.open();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await setText(page, 'क');
  const dialogs = collectDialogs(page);
  await page.click(EDITOR);
  await page.click('#newBtn');
  assert.deepEqual(dialogs, ['confirm']);
  await setText(page, 'ख');
  await page.reload();
  assert.deepEqual(dialogs, ['confirm', 'beforeunload']);
});

test('Ctrl+S saves under the name being typed, and the saved state persists', async () => {
  const page = await app.open();
  await setText(page, 'क॑');
  await page.fill('#filenameInput', 'mantra');
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+s')]);
  assert.equal(download.suggestedFilename(), 'mantra.txt');
  assert.equal(await readFile(await download.path(), 'utf8'), 'क॑');
  await page.waitForTimeout(500);
  await page.reload();
  assert.equal(await page.inputValue('#filenameInput'), 'mantra.txt');
  assert.match(await page.textContent('#saveStatusBadge'), /Saved/);
});

test('Ctrl+O opens the file picker and Alt+N starts a new document', async () => {
  const page = await app.open();
  await page.focus(EDITOR);
  // Listen before pressing: the browser needs a moment to start reporting the picker
  const opened = page.waitForEvent('filechooser');
  await page.evaluate(() => 0);
  await page.keyboard.press('Control+o');
  const chooser = await opened;
  await chooser.setFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('वेदः') });
  await page.waitForFunction(() => window.__fileManager.currentFileName === 'x.txt');
  assert.equal(await value(page), 'वेदः');
  await page.keyboard.press('Alt+n');
  assert.equal(await value(page), '');
});

test('a file dropped outside the editor does not leave the page', async () => {
  const page = await app.open();
  const prevented = await page.evaluate(() => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(['x'], 'x.txt'));
    return ['dragover', 'drop'].map((type) => {
      const e = new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true });
      document.getElementById('appStatusbar').dispatchEvent(e);
      return e.defaultPrevented;
    });
  });
  assert.deepEqual(prevented, [true, true]);
});

test('service worker: serves updates, skips 404s, works offline', async (t) => {
  const overrides = new Map();
  const server = await serve(overrides);
  const context = await app.browser.newContext();
  t.after(async () => { await context.close(); server.close(); });
  const page = await context.newPage();
  await page.goto(server.url);
  await page.waitForFunction(() => navigator.serviceWorker.controller);

  overrides.set('/css/keyboard.css', '/* new deploy */');
  await page.reload();
  const css = await page.evaluate(() => fetch('/css/keyboard.css').then((r) => r.text()));
  assert.equal(css, '/* new deploy */');

  const missing = await page.evaluate(async () => {
    const { status } = await fetch('/nope.js');
    return [status, !!(await caches.match('/nope.js'))];
  });
  assert.deepEqual(missing, [404, false]);

  server.close();
  await page.reload();
  await page.waitForFunction(() => window.__phoneticSuggester);
  assert.match(await value(page), /^ॐ हिर/);
});
