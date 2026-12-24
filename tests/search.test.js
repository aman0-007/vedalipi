import test from 'node:test';
import assert from 'node:assert/strict';
import { findMatches, replaceMatches } from '../js/editor/search.js';

const TEXT = 'अ॒ग्निमी॑ळे अग्निः अ॒ग्निना॑';
const found = (text, query, options) => findMatches(text, query, options).map(({ start, end }) => text.slice(start, end));

test('exact search respects svaras', () => {
  assert.deepEqual(found(TEXT, 'अग्नि'), ['अग्नि']);
  assert.deepEqual(found(TEXT, 'अ॒ग्नि'), ['अ॒ग्नि', 'अ॒ग्नि']);
});

test('ignoring svaras finds accented and plain text either way', () => {
  for (const query of ['अग्नि', 'अ॒ग्नि॑']) {
    assert.deepEqual(found(TEXT, query, { ignoreSvara: true }), ['अ॒ग्नि', 'अग्नि', 'अ॒ग्नि']);
  }
  assert.deepEqual(found('ईळे॑ क', 'ईळे', { ignoreSvara: true }), ['ईळे॑']); // trailing accent included
  assert.deepEqual(found('कं कः', 'क', { ignoreSvara: true }).length, 2);
});

test('no matches for empty or accent-only queries; matches do not overlap', () => {
  assert.deepEqual(found(TEXT, ''), []);
  assert.deepEqual(found(TEXT, '॑', { ignoreSvara: true }), []);
  assert.equal(found('ममम', 'मम').length, 1);
});

test('replaceMatches', () => {
  const matches = findMatches(TEXT, 'अग्नि', { ignoreSvara: true });
  assert.equal(replaceMatches(TEXT, matches, 'इन्द्र'), 'इन्द्रमी॑ळे इन्द्रः इन्द्रना॑');
  assert.equal(replaceMatches('क', [], 'ख'), 'क');
});
