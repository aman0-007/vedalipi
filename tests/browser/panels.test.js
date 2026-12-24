import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, setText, value, devices, EDITOR } from './helpers.js';

const app = setup();
const { defaultBrowserType, ...pixel } = devices['Pixel 7'];
const menu = async (page, action) => {
  await page.click('#moreBtn');
  await page.click(`#moreMenu [data-action="${action}"]`);
};

test('find looks past svaras, steps through matches and selects on close', async () => {
  const page = await app.open();
  await setText(page, 'अ॒ग्निमी॑ळे\nअग्निः');
  await page.evaluate(() => window.__sanskritEditor.textarea.setSelectionRange(0, 0));
  await page.keyboard.press('Control+f');
  await page.fill('#findInput', 'अग्नि');
  assert.equal(await page.textContent('#findCount'), '1 / 2');
  assert.equal(await page.locator('.find-marker').count(), 1);
  await page.keyboard.press('Enter');
  assert.equal(await page.textContent('#findCount'), '2 / 2');
  await page.keyboard.press('Enter');
  assert.equal(await page.textContent('#findCount'), '1 / 2');
  await page.uncheck('#findIgnoreSvara');
  assert.equal(await page.textContent('#findCount'), '1 / 1');
  await page.check('#findIgnoreSvara');
  await page.focus('#findInput');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => getSelection().toString()), 'अ॒ग्नि');
  assert.equal(await page.isVisible('#findBar'), false);
  assert.equal(await page.locator('.find-marker').count(), 0);
});

test('the virtual keyboard types into the find field, with smart vowels', async () => {
  const page = await app.open();
  await setText(page, 'गम किम्');
  await page.keyboard.press('Control+f');
  for (const char of ['क', 'इ', 'म']) await page.click(`.kb-main [data-char="${char}"]`);
  assert.equal(await page.inputValue('#findInput'), 'किम');
  assert.equal(await page.textContent('#findCount'), '1 / 1');
  await page.click('#kbBackspaceKey');
  assert.equal(await page.inputValue('#findInput'), 'कि');
  assert.equal(await value(page), 'गम किम्');
});

test('replace one, replace all, and undo each in one step', async () => {
  const page = await app.open();
  const text = 'अ॒ग्नि अग्नि अ॒ग्नि';
  await setText(page, text);
  await page.evaluate(() => window.__sanskritEditor.textarea.setSelectionRange(0, 0));
  await page.keyboard.press('Control+f');
  await page.fill('#findInput', 'अग्नि');
  await page.fill('#replaceInput', 'agni');
  await page.click('[data-find="replace"]');
  assert.equal(await value(page), 'agni अग्नि अ॒ग्नि');
  assert.equal(await page.textContent('#findCount'), '1 / 2');
  assert.equal(await page.isVisible('#phoneticPopup'), false);
  await page.click('[data-find="replaceAll"]');
  assert.equal(await value(page), 'agni agni agni');
  assert.equal(await page.textContent('#findCount'), '2 replaced');
  await page.click('#undoBtn');
  assert.equal(await value(page), 'agni अग्नि अ॒ग्नि');
  await page.click('#undoBtn');
  assert.equal(await value(page), text);
});

test('finding scrolls to a match far away', async () => {
  const page = await app.open();
  await setText(page, `${'क\n'.repeat(200)}ज्ञान\n${'क\n'.repeat(200)}`);
  await page.evaluate(() => { window.__sanskritEditor.textarea.setSelectionRange(0, 0); });
  await page.keyboard.press('Control+f');
  await page.fill('#findInput', 'ज्ञान');
  await page.waitForTimeout(100); // scrolling redraws the marker
  const [marker, editor] = [await page.locator('.find-marker').boundingBox(), await page.locator(EDITOR).boundingBox()];
  assert.ok(marker.y > editor.y && marker.y + marker.height < editor.y + editor.height);
});

test('settings apply at once, persist and reset', async () => {
  const page = await app.open();
  await menu(page, 'settings');
  await page.fill('#setFontSize', '32');
  await page.selectOption('#setTheme', 'dark');
  await page.uncheck('#setLineNumbers');
  await page.selectOption('#keyboardSize', 'large');
  await page.selectOption('#setPageWidth', 'full');
  const state = () => page.evaluate(() => [
    getComputedStyle(sanskritEditor).fontSize, document.documentElement.dataset.theme,
    lineGutter.offsetWidth > 0, virtualKeyboard.offsetHeight, document.querySelector('.editor-container').offsetWidth
  ]);
  const changed = ['32px', 'dark', false, 430, 1280];
  assert.deepEqual(await state(), changed);
  await page.reload();
  assert.deepEqual(await state(), changed);
  await menu(page, 'settings');
  await page.click('#resetSettings');
  assert.deepEqual(await state(), ['26px', 'light', true, 340, 1040]);
});

test('theme follows the system until chosen', async () => {
  const page = await app.open({ colorScheme: 'dark' });
  const theme = () => page.getAttribute('html', 'data-theme');
  assert.equal(await theme(), 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  await page.click('#themeToggleBtn');
  await page.emulateMedia({ colorScheme: 'light' });
  assert.equal(await theme(), 'dark');
});

test('documents: new keeps the old one, which can be reopened and deleted', async () => {
  const page = await app.open();
  await setText(page, 'प्रथमम्');
  await page.click('#newBtn');
  await setText(page, 'द्वितीयम्');
  await page.click('#documentsBtn');
  assert.deepEqual(await page.$$eval('#documentList .doc-snippet', (els) => els.map((el) => el.textContent)), ['द्वितीयम्', 'प्रथमम्']);
  await page.click('#documentList .doc-open >> nth=1');
  assert.equal(await value(page), 'प्रथमम्');
  assert.match(await page.textContent('#saveStatusBadge'), /Unsaved/);

  await page.click('#documentsBtn');
  page.once('dialog', (d) => d.accept());
  await page.click('#documentList .current .doc-delete');
  assert.equal(await page.locator('#documentList .doc-snippet', { hasText: 'प्रथमम्' }).count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await value(page), '');
  await page.reload();
  assert.equal(await value(page), '');
});

test('two tabs editing one document keep both versions', async () => {
  const page = await app.open();
  await setText(page, 'मूलम्');
  await page.waitForTimeout(500);
  const other = await page.context().newPage();
  await other.goto(app.server.url);
  await other.waitForFunction(() => window.__phoneticSuggester);
  assert.equal(await value(other), 'मूलम्');
  await setText(other, 'मूलम् ख');
  await other.waitForTimeout(500);
  await setText(page, 'मूलम् क');
  await page.waitForTimeout(500);
  await page.click('#documentsBtn');
  assert.deepEqual(
    (await page.$$eval('#documentList .doc-snippet', (els) => els.map((el) => el.textContent))).sort(),
    ['मूलम् क', 'मूलम् ख']
  );
});

test('a draft from the previous version is carried over', async () => {
  const page = await app.open({
    initScript: () => {
      if (localStorage.getItem('test_done')) return;
      localStorage.setItem('test_done', '1');
      localStorage.setItem('vedalipi_draft_v1', JSON.stringify({ text: 'पुराणम्', fileName: 'old.txt', isDirty: true }));
    }
  });
  assert.equal(await value(page), 'पुराणम्');
  await page.reload();
  assert.equal(await value(page), 'पुराणम्');
  assert.equal(await page.inputValue('#filenameInput'), 'old.txt');
});

test('focus mode hides everything but the text; Escape leaves it', async () => {
  const page = await app.open();
  await page.keyboard.press('F9');
  for (const id of ['#appHeader', '#appStatusbar', '#virtualKeyboard']) assert.equal(await page.isVisible(id), false, id);
  await page.keyboard.type('क');
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#appHeader'), true);
});

test('printing lays out the whole text and only the text', async () => {
  const page = await app.open();
  await setText(page, 'अ॒ग्निमी॑ळे\n'.repeat(150));
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.isVisible('#app'), false);
  assert.equal(await page.title(), 'sri_suktam');
  assert.ok((await page.locator('#printArea').boundingBox()).height > 3000);
  await page.emulateMedia({ media: null });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.textContent('#printArea'), '');
  const pdf = (await page.pdf()).toString('latin1');
  assert.ok((pdf.match(/\/Type \/Page\b/g) || []).length > 2);
});

test('the guide shows on the first visit only', async () => {
  const context = await app.browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.goto(app.server.url);
  await page.waitForSelector('#guideDialog[open]');
  await page.click('#guideDialog .btn-primary');
  await page.reload();
  await page.waitForFunction(() => window.__phoneticSuggester);
  assert.equal(await page.isVisible('#guideDialog'), false);
  await context.close();
});

test('phone: one-row header, everything else in the menu', async () => {
  const page = await app.open(pixel);
  assert.ok((await page.locator('#appHeader').boundingBox()).height <= 50);
  for (const id of ['#undoBtn', '#redoBtn', '#saveBtn', '#kbToggleBtn', '#moreBtn']) assert.equal(await page.isVisible(id), true, id);
  await page.tap('#moreBtn');
  const items = await page.$$eval('#moreMenu [role^=menuitem]', (els) => els.filter((el) => el.offsetParent).map((el) => el.dataset.action));
  assert.deepEqual(items, ['new', 'open', 'documents', 'copy', 'phonetic', 'zoomIn', 'zoomOut', 'theme', 'find', 'print', 'focusMode', 'settings', 'guide']);
  await page.tap('[data-action="zoomIn"]:visible');
  assert.equal(await page.isVisible('#moreMenu'), false);
  assert.equal(await page.$eval(EDITOR, (el) => el.style.fontSize), '20px');
});

test('the menu works from the keyboard', async () => {
  const page = await app.open();
  await page.focus('#moreBtn');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'guide');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'moreBtn');
});

test('pinching the text changes its size', async () => {
  const page = await app.open(pixel);
  const size = await page.evaluate(() => {
    const target = window.__sanskritEditor.textarea;
    const send = (type, gap) => {
      const touches = [100, 100 + gap].map((clientX, identifier) => new Touch({ identifier, target, clientX, clientY: 150 }));
      target.dispatchEvent(new TouchEvent(type, { touches, bubbles: true, cancelable: true }));
    };
    send('touchstart', 100);
    send('touchmove', 150);
    return target.style.fontSize;
  });
  assert.equal(size, '27px');
});
