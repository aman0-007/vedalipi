import test from 'node:test';
import assert from 'node:assert/strict';
import { getDocument, listDocuments, pruneDocuments } from '../js/files/document-library.js';
import { DEFAULT_SETTINGS, Settings } from '../js/settings.js';
import { readJson, writeJson } from '../js/storage.js';

function useStorage(storage) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => storage() });
}
function memoryStorage(data = new Map()) {
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    key: (i) => [...data.keys()][i],
    get length() { return data.size; }
  };
  useStorage(() => storage);
  return data;
}
const put = (id, doc) => writeJson(`vedalipi_doc_${id}`, { text: 'क', fileName: `${id}.txt`, isDirty: false, updatedAt: 1, ...doc });

test('blocked or broken storage falls back', () => {
  useStorage(() => { throw new Error('denied'); });
  assert.equal(readJson('x', 'fallback'), 'fallback');
  assert.equal(writeJson('x', 1), false);
  assert.deepEqual(listDocuments(), []);
  assert.equal(new Settings().get('theme'), DEFAULT_SETTINGS.theme);
  memoryStorage(new Map([['x', '{broken']]));
  assert.equal(readJson('x', 'fallback'), 'fallback');
});

test('documents round-trip exactly and list newest first', () => {
  memoryStorage();
  const text = 'अ॒ग्निमी॑ळे\n\u1CDA';
  put('a', { text, isDirty: true, updatedAt: 5, format: { eol: '\r\n', bom: true } });
  put('b', { updatedAt: 9 });
  writeJson('vedalipi_doc_bad', { nope: 1 });
  assert.deepEqual(listDocuments().map((doc) => doc.id), ['b', 'a']);
  assert.deepEqual(getDocument('a'), {
    id: 'a', text, fileName: 'a.txt', isDirty: true, format: { eol: '\r\n', bom: true }, isSample: false, updatedAt: 5
  });
});

test('pruning never drops unsaved work or the open document', () => {
  memoryStorage();
  put('open', { updatedAt: 0 });
  put('unsaved', { updatedAt: 1, isDirty: true });
  for (let i = 2; i < 6; i++) put(`saved${i}`, { updatedAt: i });
  pruneDocuments('open', 2);
  assert.deepEqual(listDocuments().map((doc) => doc.id), ['saved5', 'saved4', 'unsaved', 'open']);
});

test('settings persist and keep the theme chosen in older versions', () => {
  const data = memoryStorage(new Map([['sanskrit_editor_theme', 'dark']]));
  const settings = new Settings();
  assert.equal(settings.get('theme'), 'dark');
  settings.set('fontSize', 30);
  assert.equal(new Settings().get('fontSize'), 30);
  settings.reset();
  data.delete('sanskrit_editor_theme');
  assert.deepEqual(new Settings().values, { ...DEFAULT_SETTINGS });
});
