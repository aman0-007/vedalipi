import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DraftStore } from '../js/files/draft-store.js';
import { getShortcutAction } from '../js/ui/shortcuts.js';

const root = new URL('../', import.meta.url);

test('service worker app shell lists every script and stylesheet', () => {
  const sw = readFileSync(new URL('service-worker.js', root), 'utf8');
  for (const dir of ['js', 'css']) {
    for (const file of readdirSync(new URL(dir, root), { recursive: true })) {
      if (/\.(js|css)$/.test(file)) assert.ok(sw.includes(`'./${dir}/${file}'`), file);
    }
  }
});

test('draft store round-trips text exactly and survives bad storage', () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const store = new DraftStore(() => storage);
  assert.equal(store.load(), null);
  const draft = { text: 'अ॒ग्निमी॑ळे\n\u1CDA', fileName: 'a.txt', isDirty: true };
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
