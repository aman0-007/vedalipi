import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, setText, value, devices, EDITOR } from './helpers.js';

const app = setup();
const { defaultBrowserType, ...pixel } = devices['Pixel 7'];
const key = (char) => `.kb-main .kb-key[data-char="${char}"]`;
const bar = (n) => `.quick-key:nth-child(${n})`;
const center = async (page, selector) => {
  const box = await page.locator(selector).boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};
const setSetting = (page, name, val) => page.evaluate(([n, v]) => window.__settings.set(n, v), [name, val]);
// The page hears about a new size slightly after setViewportSize returns
const resizeWindow = async (page, size) => {
  await page.evaluate(() => {
    window.__resized = new Promise((done) => addEventListener('resize', () => requestAnimationFrame(done), { once: true }));
  });
  await page.setViewportSize(size);
  await page.evaluate(() => window.__resized);
};
const panel = (page) => page.locator('#virtualKeyboard').boundingBox();

test('an accented word is typed without changing page', async () => {
  for (const [options, press] of [[{}, 'click'], [pixel, 'tap']]) {
    const page = await app.open(options);
    await setText(page, '');
    const steps = [key('अ'), bar(2), key('ग'), key('\u094D'), key('न'), key('इ'), key('म'), key('ई'), bar(1), key('ळ'), key('ए')];
    for (const step of steps) await page[press](step);
    assert.equal(await value(page), 'अ॒ग्निमी॑ळे');
  }
});

test('vowel keys show what they will type, unless switched off', async () => {
  const page = await app.open();
  const label = () => page.textContent(`${key('इ')} .key-char`);
  await setText(page, 'क');
  assert.equal(await label(), '◌ि');
  await setText(page, 'क ');
  assert.equal(await label(), 'इ');
  await setText(page, 'क');
  await setSetting(page, 'smartVowels', false);
  assert.equal(await label(), 'इ');
  await page.click(key('इ'));
  assert.equal(await value(page), 'कइ');
});

test('holding a key offers variants: slide to one, or release and tap', async () => {
  const page = await app.open();
  await setText(page, '');
  await page.mouse.move(...await center(page, key('क')));
  await page.mouse.down();
  await page.waitForSelector('.kb-variants.visible');
  await page.mouse.move(...await center(page, '[data-variant="क्ष"]'));
  await page.mouse.up();
  assert.equal(await value(page), 'क्ष');

  await page.mouse.move(...await center(page, bar(1)));
  await page.mouse.down();
  await page.waitForSelector('.kb-variants.visible');
  await page.mouse.up();
  assert.equal(await value(page), 'क्ष');
  await page.click('[data-variant="\u1CDB"]');
  assert.equal(await value(page), 'क्ष\u1CDB');

  await page.click(key('त'), { button: 'right' });
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('.kb-variants'), false);
});

test('two overlapping thumbs keep their order, and sliding off cancels', async () => {
  const page = await app.open(pixel);
  await setText(page, '');
  const touch = (type, selector, pointerId, dx = 0) => page.evaluate(([t, s, id, d]) => {
    const el = document.querySelector(s);
    const box = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(t, {
      pointerId: id, pointerType: 'touch', bubbles: true, button: 0,
      clientX: box.left + box.width / 2 + d, clientY: box.top + box.height / 2
    }));
  }, [type, selector, pointerId, dx]);
  await touch('pointerdown', key('क'), 1);
  assert.equal(await page.textContent('.kb-preview.visible'), 'क');
  await touch('pointerdown', key('म'), 2);
  await touch('pointerup', key('क'), 1);
  await touch('pointerup', key('म'), 2);
  assert.equal(await value(page), 'कम');
  await touch('pointerdown', key('ल'), 3);
  await touch('pointermove', key('ल'), 3, 120);
  await touch('pointerup', key('ल'), 3, 120);
  assert.equal(await value(page), 'कम');
});

test('holding Backspace keeps deleting, a tap deletes one mark', async () => {
  const page = await app.open();
  await setText(page, `${'क'.repeat(30)}कि॑`);
  await page.click('#kbBackspaceKey');
  assert.equal(await value(page), `${'क'.repeat(30)}कि`);
  await page.mouse.move(...await center(page, '#kbBackspaceKey'));
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  const { length } = await value(page);
  assert.ok(length < 29, `${length} left`);
  await page.waitForTimeout(200);
  assert.equal((await value(page)).length, length);
});

test('keys work from the keyboard and Alt+digits type the svara row', async () => {
  const page = await app.open();
  await setText(page, 'क');
  await page.focus(key('म'));
  await page.keyboard.press('Enter');
  assert.equal(await value(page), 'कम');
  await page.focus(EDITOR);
  await page.keyboard.press('Alt+1');
  await page.keyboard.press('Alt+2');
  await page.keyboard.press('Alt+0');
  assert.equal(await value(page), 'कम॒॑ॐ');
});

test('height is dragged, bounded, remembered and reset', async () => {
  const page = await app.open();
  const before = (await panel(page)).height;
  const drag = async (dy) => {
    const box = await page.locator('.kb-resizer').boundingBox();
    await page.mouse.move(640, box.y + 4);
    await page.mouse.down();
    await page.mouse.move(640, box.y + 4 + dy, { steps: 4 });
    await page.mouse.up();
  };
  await drag(-80);
  assert.ok(Math.abs((await panel(page)).height - before - 80) <= 1);
  await page.reload();
  assert.ok(Math.abs((await panel(page)).height - before - 80) <= 1);
  await drag(600);
  assert.equal((await panel(page)).height, 220);
  await page.dblclick('.kb-resizer');
  assert.equal((await panel(page)).height, before);
});

test('docks at the side and floats, staying inside the window', async () => {
  const page = await app.open();
  await page.click('#kbDockBtn');
  const side = await panel(page);
  assert.equal(Math.round(side.x + side.width), 1280);
  assert.ok(side.height > 500);
  assert.ok((await page.locator(EDITOR).boundingBox()).x + 100 < side.x);

  await page.click('#kbDockBtn');
  const box = await panel(page);
  const grip = [box.x + box.width / 2 + 60, box.y + 22];
  await page.mouse.move(...grip);
  await page.mouse.down();
  await page.mouse.move(grip[0] + 100, grip[1] - 100, { steps: 4 });
  await page.mouse.up();
  const moved = await panel(page);
  assert.deepEqual([Math.round(moved.x - box.x), Math.round(moved.y - box.y)], [100, -100]);
  await resizeWindow(page, { width: 900, height: 600 });
  const shrunk = await panel(page);
  assert.ok(shrunk.x >= 0 && shrunk.x + shrunk.width <= 900 && shrunk.y >= 0);

  // Phones ignore the choice
  await resizeWindow(page, { width: 400, height: 800 });
  const phone = await panel(page);
  assert.deepEqual([phone.x, phone.width], [0, 400]);
});

test('sideways phones get the keyboard beside the text', async () => {
  const page = await app.open({ ...pixel, viewport: { width: 840, height: 390 } });
  const box = await panel(page);
  assert.ok(box.x >= 400);
  const editor = await page.locator(EDITOR).boundingBox();
  assert.ok(editor.width > 300 && editor.height > 300, JSON.stringify(editor));
});

test('all main keys and the action row are visible at each size', async () => {
  const page = await app.open(pixel);
  for (const [width, height] of [[320, 568], [360, 740], [412, 839], [840, 390]]) {
    await page.setViewportSize({ width, height });
    for (const size of [null, 296, 430]) {
      await setSetting(page, 'keyboardHeight', size);
      const hidden = await page.evaluate(() => {
        const body = document.getElementById('kbBody').getBoundingClientRect();
        return [...document.querySelectorAll('.kb-main .kb-key')]
          .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > body.bottom + 1 || r.right > innerWidth || r.width < 24; }).length;
      });
      assert.equal(hidden, 0, `${width}x${height} size ${size}`);
    }
  }
});

test('typing below the visible part scrolls to the cursor', async () => {
  const page = await app.open();
  await setText(page, 'क');
  for (let i = 0; i < 25; i++) await page.click('#kbEnterKey');
  const { top, bottom, height } = await page.evaluate(() => {
    const editor = window.__sanskritEditor;
    const box = editor.textarea.getBoundingClientRect();
    const { top: caret } = editor.getCaretCoordinates();
    return { top: caret - box.top, bottom: caret - box.top + 20, height: box.height };
  });
  assert.ok(top >= 0 && bottom <= height, `${top} ${bottom} ${height}`);
});

test('most used rare marks come first on the Vedic page', async () => {
  const page = await app.open();
  await page.click('[data-cat="vedic"]');
  for (const char of ['\u1CD0', '\u1CD8', '\u1CD8']) await page.click(`.keyboard-body [data-char="${char}"] >> nth=-1`);
  await page.click('[data-cat="main"]');
  await page.click('[data-cat="vedic"]');
  const first = await page.$$eval('.key-section:first-child .kb-key', (keys) => keys.map((k) => k.dataset.char));
  assert.deepEqual(first, ['\u1CD8', '\u1CD0']);
});

test('hold and slide works with real touch input', async () => {
  const page = await app.open(pixel);
  await setText(page, '');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
  const from = await center(page, key('श'));
  await touch('touchStart', from);
  await page.waitForSelector('.kb-variants.visible');
  const to = await center(page, '[data-variant="श्र"]');
  for (let i = 1; i <= 5; i++) {
    await touch('touchMove', [from[0] + (to[0] - from[0]) * i / 5, from[1] + (to[1] - from[1]) * i / 5]);
  }
  await touch('touchEnd');
  assert.equal(await value(page), 'श्र');
  assert.equal(await page.isVisible('.kb-variants'), false);
});
