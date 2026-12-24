import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DraftStore } from '../js/files/draft-store.js';
import { decodeText, encodeText, normalizeFileName } from '../js/files/text-format.js';
import { getShortcutAction } from '../js/ui/shortcuts.js';

const root = new URL('../', import.meta.url);

test('service worker app shell lists every asset', () => {
  const sw = readFileSync(new URL('service-worker.js', root), 'utf8');
  for (const dir of ['js', 'css', 'fonts', 'icons']) {
    for (const file of readdirSync(new URL(dir, root), { recursive: true })) {
      if (/\.(js|css|woff2|png)$/.test(file)) assert.ok(sw.includes(`'./${dir}/${file}'`), file);
    }
  }
});

test('draft store round-trips text exactly and survives bad storage', () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const store = new DraftStore(() => storage);
  assert.equal(store.load(), null);
  const draft = { text: 'अ॒ग्निमी॑ळे\n\u1CDA', fileName: 'a.txt', isDirty: true, format: { eol: '\r\n', bom: true } };
  assert.equal(store.save(draft), true);
  assert.deepEqual(store.load(), draft);
  data.forEach((_, key) => data.set(key, '{broken'));
  assert.equal(store.load(), null);

  const blocked = new DraftStore(() => { throw new Error('denied'); });
  assert.equal(blocked.load(), null);
  const warn = console.warn;
  console.warn = () => {};
  assert.equal(blocked.save(draft), false);
  console.warn = warn;
});

test('file shortcuts', () => {
  const action = (e) => getShortcutAction({ key: '', code: '', ...e });
  assert.equal(action({ key: 's', ctrlKey: true }), 'save');
  assert.equal(action({ key: 'o', metaKey: true }), 'open');
  assert.equal(action({ key: 'n', altKey: true }), 'new');
  assert.equal(action({ key: 'Dead', code: 'KeyN', altKey: true }), 'new'); // macOS Option+N
  assert.equal(action({ key: 'े', code: 'KeyS', ctrlKey: true }), 'save'); // Devanagari layout
  assert.equal(action({ key: 's', ctrlKey: true, shiftKey: true }), null);
  assert.equal(action({ key: 'n', altKey: true, ctrlKey: true }), null); // AltGr
  assert.equal(action({ key: 's' }), null);
});

test('files keep their exact bytes when opened and saved', () => {
  for (const content of ['', 'क\nख', 'क\r\nख\r\n', 'क\rख', '\uFEFFक॑\r\nख', '\uFEFF\uFEFFक', 'क\u094D\u200Dष e\u0301']) {
    const bytes = new TextEncoder().encode(content);
    const { text, format } = decodeText(bytes.buffer);
    assert.doesNotMatch(text, /\r/);
    assert.deepEqual(new TextEncoder().encode(encodeText(text, format)), bytes, JSON.stringify(content));
  }
});

test('UTF-16 is converted, other encodings are refused', () => {
  const utf16 = new Uint8Array([0xFF, 0xFE, 0x15, 0x09]); // BOM + क
  assert.deepEqual(decodeText(utf16.buffer), { text: 'क', format: { eol: '\n', bom: false } });
  assert.throws(() => decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xE9]).buffer), TypeError);
});

test('file names', () => {
  const cases = { 'a.txt ': 'a.txt', 'B.TXT': 'B.TXT', ' veda': 'veda.txt', '  ': 'untitled.txt', 'v1.2': 'v1.2.txt' };
  for (const [typed, expected] of Object.entries(cases)) assert.equal(normalizeFileName(typed), expected);
});
