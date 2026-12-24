import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setup, setText, value, devices, EDITOR } from './helpers.js';

const app = setup();
const { defaultBrowserType, ...pixel } = devices['Pixel 7'];

test('word count ignores dandas, verse numbers and lone marks', async () => {
  const page = await app.open();
  const counts = { '': 0, 'राम ।': 1, '। राम': 1, 'अ॒ग्निमी॑ळे पु॒रोहि॑तं ॥ १ ॥': 2, 'ॐ नमः': 2, '१ 2 ॥': 0, 'क॥ख': 2 };
  for (const [text, expected] of Object.entries(counts)) {
    await setText(page, text);
    assert.equal(await page.textContent('#statWords'), String(expected), text);
  }
});

test('Unicode inspector shows the character before the cursor with its marks', async () => {
  const page = await app.open();
  const codes = () => page.textContent('#statInspectCodes');
  await setText(page, 'राणी॑');
  assert.equal(await codes(), 'U+0923 U+0940 U+0951');
  await setText(page, 'क😀');
  assert.equal(await codes(), 'U+1F600');
  await setText(page, '\u0951');
  assert.equal(await codes(), 'U+0951');
  await setText(page, '');
  assert.equal(await codes(), '');
});

test('Copy button recovers after repeated clicks', async () => {
  const page = await app.open({ permissions: ['clipboard-read', 'clipboard-write'] });
  const before = await page.innerHTML('#copyBtn');
  await page.click('#copyBtn');
  await page.waitForFunction(() => copyBtn.textContent === '✓ Copied');
  await page.click('#copyBtn');
  await page.waitForTimeout(1800);
  assert.equal(await page.innerHTML('#copyBtn'), before);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await value(page));
});

test('Copy falls back without the clipboard API and keeps the selection', async () => {
  const page = await app.open({ initScript: () => Object.defineProperty(navigator, 'clipboard', { value: undefined }) });
  await setText(page, 'नमः');
  await page.click('#copyBtn');
  assert.equal(await page.textContent('#copyBtn'), '✓ Copied');
  assert.deepEqual(await page.$eval(EDITOR, (el) => [el.selectionStart, el.selectionEnd]), [3, 3]);
});

test('the app starts when browser storage is blocked', async () => {
  const page = await app.open({
    initScript: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } })
  });
  assert.match(await value(page), /^ॐ हिर/);
  await page.click('#themeToggleBtn');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
  assert.deepEqual(page.errors, []);
});

test('sample texts open without losing the document being written', async () => {
  const page = await app.open();
  await setText(page, 'मम');
  const openSample = async (id) => {
    await page.click('#documentsBtn');
    await page.click(`[data-sample="${id}"]`);
  };
  await openSample('gayatri-mantra');
  assert.equal(await page.inputValue('#filenameInput'), 'gayatri-mantra.txt');
  await openSample('rigveda-1-1');
  assert.match(await value(page), /अ॒ग्निमी॑ळे/);
  // Untouched samples are not listed as documents
  await page.click('#documentsBtn');
  assert.deepEqual(await page.$$eval('#documentList .doc-name', (els) => els.map((el) => el.textContent)), ['rigveda-1-1.txt', 'sri_suktam.txt']);
});

const pick = async (page, name, buffer) => {
  await page.setInputFiles('#fileInput', { name, mimeType: 'text/plain', buffer });
};

test('a Windows file round-trips byte for byte, also after a reload', async () => {
  const page = await app.open();
  const bytes = Buffer.from('\uFEFFक॑\r\nख\r\n');
  await pick(page, 'win.txt', bytes);
  await page.waitForFunction(() => window.__fileManager.currentFileName === 'win.txt');
  assert.equal(await page.textContent('#statBytes'), `${bytes.length} B`);
  await page.waitForTimeout(500);
  await page.reload();
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#saveBtn')]);
  assert.deepEqual(await readFile(await download.path()), bytes);
});

test('a file that is not Unicode is refused and the document kept', async () => {
  const page = await app.open();
  const before = await value(page);
  const [dialog] = await Promise.all([
    page.waitForEvent('dialog').then(async (d) => { await d.accept(); return d; }),
    pick(page, 'latin1.txt', Buffer.from([0x63, 0x61, 0x66, 0xE9]))
  ]);
  assert.match(dialog.message(), /not UTF-8/);
  assert.equal(await value(page), before);
});

test('only file drags are intercepted', async () => {
  const page = await app.open();
  const result = await page.evaluate(() => [false, true].map((withFile) => {
    const dataTransfer = new DataTransfer();
    if (withFile) dataTransfer.items.add(new File(['x'], 'x.txt'));
    else dataTransfer.setData('text/plain', 'x');
    const e = new DragEvent('dragenter', { dataTransfer, bubbles: true, cancelable: true });
    document.getElementById('sanskritEditor').dispatchEvent(e);
    return [e.defaultPrevented, document.getElementById('dropOverlay').classList.contains('active')];
  }));
  assert.deepEqual(result, [[false, false], [true, true]]);
});

test('every toolbar control is on screen at every width', async () => {
  const page = await app.open(pixel);
  await setText(page, 'क'); // the Unsaved badge is the wider one
  for (const width of [320, 360, 412, 480, 520, 521, 600, 768, 769, 860, 861, 900, 901, 1260, 1261, 1280, 1366, 1400, 1401, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(200); // buttons animate to their new size
    const outside = await page.evaluate(() => [...document.querySelectorAll('#appHeader button, #appHeader input')].filter((el) => el.offsetParent)
      .filter((el) => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.width < 26; })
      .map((el) => el.id));
    assert.deepEqual(outside, [], `${width}px`);
  }
});

test('marks on the virtual keys are not cut off', async () => {
  for (const options of [pixel, {}]) {
    const page = await app.open(options);
    await page.evaluate(() => window.__virtualKeyboard.setCategory('all'));
    // Ink bounds of each symbol, from the baseline of its rendered text
    const clipped = await page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('2d');
      return [...document.querySelectorAll('.kb-key')].filter((key) => {
        const span = key.querySelector('.key-char');
        const cs = getComputedStyle(span);
        ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
        const m = ctx.measureText(span.textContent);
        const probe = document.createElement('i');
        probe.style.cssText = 'display:inline-block;width:0;height:0';
        const line = document.createElement('span');
        line.append(...span.childNodes, probe);
        span.append(line);
        const baseline = probe.getBoundingClientRect().bottom;
        const box = key.getBoundingClientRect();
        probe.remove();
        return baseline - m.actualBoundingBoxAscent < box.top || baseline + m.actualBoundingBoxDescent > box.bottom;
      }).map((key) => key.title);
    });
    assert.deepEqual(clipped, []);
  }
});

test('nothing is loaded from other sites and pinch zoom is allowed', async () => {
  const page = await app.open();
  const urls = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.reload();
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  assert.ok(urls.some((url) => url.endsWith('.woff2')));
  assert.deepEqual(urls.filter((url) => !url.startsWith(app.server.url)), []);
  assert.ok(await page.evaluate(() => document.fonts.check('20px "Noto Serif Devanagari"', 'क')));
  assert.doesNotMatch(await page.getAttribute('meta[name=viewport]', 'content'), /user-scalable|maximum-scale/);
});
