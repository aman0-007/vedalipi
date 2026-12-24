import test from 'node:test';
import assert from 'node:assert/strict';
import { MAIN_ROWS, SVARA_BAR, VARIANTS, getVariants, resolveVowel } from '../js/keyboard/layout.js';

test('main page is a full 10-column grid with every consonant and no repeats', () => {
  const keys = MAIN_ROWS.flat();
  assert.ok(MAIN_ROWS.every((row) => row.length === 10));
  assert.equal(new Set(keys).size, 50);
  for (const c of 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ') assert.ok(keys.includes(c), c);
  assert.equal(SVARA_BAR.length, 10);
});

test('vowel keys give signs only directly after a consonant', () => {
  const cases = [
    ['', 'इ', 'इ'], ['क', 'इ', 'ि'], ['क ', 'इ', 'इ'], ['कि', 'इ', 'इ'], ['क्', 'इ', 'इ'],
    ['क॑', 'इ', 'इ'], ['क', 'अ', 'अ'], ['ज़', 'ऊ', 'ू'], ['अ', 'उ', 'उ'], ['क', 'ऋ', 'ृ'], ['क', 'ख', 'ख']
  ];
  for (const [before, key, expected] of cases) assert.equal(resolveVowel(before, key), expected, `${before}+${key}`);
});

test('every held key exists, and vowels offer both forms', () => {
  const keys = [...MAIN_ROWS.flat(), ...SVARA_BAR];
  for (const char of Object.keys(VARIANTS)) assert.ok(keys.includes(char), char);
  assert.deepEqual(getVariants('आ'), ['आ', 'ा']);
  assert.ok(getVariants('क').includes('क्ष'));
  assert.deepEqual(getVariants('म'), []);
});
