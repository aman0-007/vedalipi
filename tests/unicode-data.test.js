import test from 'node:test';
import assert from 'node:assert/strict';
import { VEDIC_SVARA_MARKS } from '../js/data/vedic-svara.js';
import { VOWELS, CONSONANT_GROUPS, MATRAS, SANSKRIT_SIGNS, DEVANAGARI_DIGITS } from '../js/data/devanagari.js';

// Official names from the Unicode Character Database
const UCD_NAMES = {
  0x1CD0: 'VEDIC TONE KARSHANA',
  0x1CD1: 'VEDIC TONE SHARA',
  0x1CD2: 'VEDIC TONE PRENKHA',
  0x1CD3: 'VEDIC SIGN NIHSHVASA',
  0x1CD4: 'VEDIC SIGN YAJURVEDIC MIDLINE SVARITA',
  0x1CD5: 'VEDIC TONE YAJURVEDIC AGGRAVATED INDEPENDENT SVARITA',
  0x1CD6: 'VEDIC TONE YAJURVEDIC INDEPENDENT SVARITA',
  0x1CD8: 'VEDIC TONE CANDRA BELOW',
  0x1CD9: 'VEDIC TONE YAJURVEDIC KATHAKA INDEPENDENT SVARITA SCHROEDER',
  0x1CDC: 'VEDIC TONE KATHAKA ANUDATTA',
  0x1CDD: 'VEDIC TONE DOT BELOW',
  0x1CDE: 'VEDIC TONE TWO DOTS BELOW',
  0x1CDF: 'VEDIC TONE THREE DOTS BELOW',
  0x1CE0: 'VEDIC TONE RIGVEDIC KASHMIRI INDEPENDENT SVARITA',
  0x1CEA: 'VEDIC SIGN ANUSVARA BAHIRGOMUKHA'
};

test('Vedic marks carry their official Unicode name', () => {
  for (const [cp, name] of Object.entries(UCD_NAMES)) {
    const mark = VEDIC_SVARA_MARKS.find((m) => m.char === String.fromCodePoint(cp));
    assert.equal(mark?.description.toUpperCase(), name);
  }
});

test('every key: code, display and combining flag match the character', () => {
  const all = [
    ...VEDIC_SVARA_MARKS, ...VOWELS, ...CONSONANT_GROUPS.flatMap((g) => g.items),
    ...MATRAS, ...SANSKRIT_SIGNS, ...DEVANAGARI_DIGITS
  ];
  for (const { char, code, display, isCombining } of all) {
    const listed = code.match(/[0-9A-F]{4}/g).map((hex) => parseInt(hex, 16));
    assert.deepEqual([...char].map((c) => c.codePointAt(0)), listed, code);
    assert.equal(!!isCombining, /^\p{M}/u.test(char), `${code} isCombining`);
    assert.equal(display, (isCombining ? '◌' : '') + char, `${code} display`);
  }
});
