import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, setText, value, EDITOR } from './helpers.js';

const app = setup();
const HISTORY_PAUSE = 350;

test('undo right after typing keeps the text available to redo', async () => {
  const page = await app.open();
  await page.click('#phoneticToggleBtn');
  await setText(page, 'A');
  await page.keyboard.type('1');
  await page.waitForTimeout(HISTORY_PAUSE);
  await page.keyboard.type('23');
  await page.keyboard.press('Control+z');
  assert.equal(await value(page), 'A1');
  await page.keyboard.press('Control+y');
  assert.equal(await value(page), 'A123');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  assert.equal(await value(page), 'A');
});

test('Tab accepts the suggestion, and still indents without one', async () => {
  const page = await app.open();
  await setText(page, '');
  await page.keyboard.type('dharma');
  await page.keyboard.press('Tab');
  assert.equal(await value(page), 'धर्मः');
  await page.keyboard.press('Tab');
  assert.equal(await value(page), 'धर्मः    ');
});

test('Space, Enter, digits and clicks accept a suggestion', async () => {
  const page = await app.open();
  await setText(page, '');
  await page.keyboard.type('rama ');
  await page.keyboard.type('sita');
  await page.keyboard.press('Enter');
  await page.keyboard.type(' dharma2');
  await page.keyboard.type('veda');
  await page.click('.phonetic-candidate[data-index="0"]');
  assert.equal(await value(page), 'रामः सीता धर्म वेदः ');
});

test('popup closes when the caret leaves the word', async () => {
  const page = await app.open();
  await setText(page, '');
  await page.keyboard.type('rama');
  await page.keyboard.press('Home');
  await page.keyboard.press('Space');
  assert.equal(await value(page), ' rama');

  // Even when Space arrives before Home is released
  await setText(page, '');
  await page.keyboard.type('rama');
  await page.keyboard.down('Home');
  await page.keyboard.press('Space');
  await page.keyboard.up('Home');
  assert.equal(await value(page), ' rama');
});

test('popup closes on undo', async () => {
  const page = await app.open();
  await setText(page, 'देव ');
  await page.keyboard.type('ra');
  await page.waitForTimeout(HISTORY_PAUSE);
  await page.keyboard.type('ma');
  await page.keyboard.press('Control+z');
  assert.equal(await value(page), 'देव ra');
  await page.keyboard.press('Space');
  assert.equal(await value(page), 'देव ra ');
});

const rows = (page) => page.evaluate(() => {
  const { textarea, gutter, lineHeight } = window.__sanskritEditor;
  textarea.style.height = '1px';
  const text = (textarea.scrollHeight - 40) / lineHeight;
  textarea.style.height = '';
  return {
    text,
    gutter: [...gutter.children].reduce((sum, row) => sum + row.offsetHeight, 0) / lineHeight,
    numbers: [...gutter.children].map((row) => row.textContent).join(),
    active: [...gutter.children].findIndex((row) => row.classList.contains('active')) + 1
  };
});

test('line numbers stay aligned while lines wrap, split, join and zoom', async () => {
  const page = await app.open();
  const check = async (label, count) => {
    const r = await rows(page);
    assert.equal(r.gutter, r.text, label);
    assert.equal(r.numbers, Array.from({ length: count }, (_, i) => i + 1).join(), label);
    return r;
  };
  await setText(page, `${'W'.repeat(80)}\nक\n${'हिर॑ण्यवर्णां॒ '.repeat(20)}\nx`);
  assert.equal((await check('wrapped', 4)).active, 4);
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Enter');
  assert.equal((await check('split', 5)).active, 2);
  await page.keyboard.press('Backspace');
  await check('join', 4);
  await page.click('#zoomInBtn');
  await check('zoom', 4);
  await page.setViewportSize({ width: 800, height: 700 });
  await page.waitForTimeout(100);
  await check('resize', 4);
  await setText(page, '');
  await check('empty', 1);
});

test('caret position is the same whether one line or the whole text is measured', async () => {
  const page = await app.open();
  await setText(page, `${'हिर॑ण्यवर्णां॒ '.repeat(20)}\nक\nकमल`);
  const [fast, full] = await page.evaluate(async () => {
    const { getCaretCoordinates } = await import('/js/transliteration/caret-position.js');
    const editor = window.__sanskritEditor;
    const pos = editor.textarea.value.length;
    return [editor.getCaretCoordinates(pos), getCaretCoordinates(editor.textarea, pos)];
  });
  assert.deepEqual(fast, full);
});

test('typing in a long document only touches the rows that changed', async () => {
  const page = await app.open();
  await setText(page, `${'ॐ हिर॑ण्यवर्णां॒ हरि॑णीं सु॒वर्ण॑रज॒तस्र॑जाम् '.repeat(4)}\n`.repeat(2000));
  const mutations = await page.evaluate(async () => {
    const editor = window.__sanskritEditor;
    let count = 0;
    const observer = new MutationObserver((list) => { count += list.length; });
    observer.observe(editor.gutter, { childList: true, subtree: true, attributes: true });
    editor.insertText('x');
    count += observer.takeRecords().length;
    return count;
  });
  assert.ok(mutations <= 2, `${mutations} mutations`);
  assert.deepEqual(page.errors, []);
  assert.ok(await page.$(EDITOR));
});
