import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, setText, value, devices, EDITOR } from './helpers.js';

const app = setup();
const { defaultBrowserType, ...pixel } = devices['Pixel 7'];
const LINES = 'क\nख\nग\nघ';

const caret = (page) => page.$eval(EDITOR, (el) => el.selectionStart);
const drawnCaretError = (page) => page.evaluate(() => {
  const editor = window.__sanskritEditor;
  const wrapper = editor.textarea.closest('.textarea-wrapper').getBoundingClientRect();
  const { style } = document.getElementById('mobileCaret');
  const { left, top } = editor.getCaretCoordinates();
  return Math.abs(parseFloat(style.left) - (left - wrapper.left + 2))
    + Math.abs(parseFloat(style.top) - (top - wrapper.top + 2));
});

test('tapping moves the caret, and the drawn caret follows', async () => {
  const page = await app.open(pixel);
  await setText(page, LINES);
  const lineHeight = await page.evaluate(() => window.__sanskritEditor.lineHeight);
  for (const line of [0, 2, 1]) {
    await page.tap(EDITOR, { position: { x: 150, y: 16 + lineHeight * (line + 0.5) } });
    await page.waitForTimeout(400); // apart enough not to be a double tap
    assert.equal(await caret(page), line * 2 + 1);
    assert.ok(await drawnCaretError(page) < 1);
  }
  // Keys insert at the tapped position
  await page.tap('#kbViramaKey');
  assert.equal(await value(page), 'क\nख्\nग\nघ');
  await page.evaluate(() => window.__sanskritEditor.undo());
  await page.waitForTimeout(100);
  assert.ok(await drawnCaretError(page) < 1);
});

test('a hardware keyboard and paste work on small touch screens', async () => {
  const page = await app.open({ ...pixel, permissions: ['clipboard-read', 'clipboard-write'] });
  await setText(page, '');
  await page.keyboard.type('rama ');
  assert.equal(await value(page), 'रामः ');
  await page.evaluate(() => navigator.clipboard.writeText('वेद'));
  await page.keyboard.press('Control+v');
  assert.equal(await value(page), 'रामः वेद');
});

test('hiding the virtual keyboard brings back the system keyboard', async () => {
  const page = await app.open(pixel);
  const mode = () => page.$eval(EDITOR, (el) => el.inputMode);
  assert.equal(await mode(), 'none');
  await page.tap('#kbCloseBtn');
  assert.equal(await mode(), 'text');
  await page.evaluate(() => document.getElementById('kbToggleBtn').click());
  assert.equal(await mode(), 'none');
});

test('Space from a phone keyboard accepts the suggestion without a keydown', async () => {
  const page = await app.open(pixel);
  await setText(page, '');
  await page.keyboard.insertText('rama');
  await page.keyboard.insertText(' ');
  assert.equal(await value(page), 'रामः ');
  // A dismissed popup keeps the Latin word
  await page.keyboard.insertText('rama');
  await page.keyboard.press('Escape');
  await page.keyboard.insertText(' ');
  assert.equal(await value(page), 'रामः rama ');
});
