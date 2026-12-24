import test from 'node:test';
import assert from 'node:assert/strict';
import { transliterateLatinToDevanagari as tr, getSanskritSuggestions as suggest, SANSKRIT_DICT } from '../js/transliteration/phonetic-engine.js';

test('transliterates common sounds', () => {
  const cases = {
    // ri after a vowel or consonant is र + i, at the start it is ऋ
    hari: 'हरि', gauri: 'गौरि', priya: 'प्रिय', kriya: 'क्रिय', shri: 'श्रि', tri: 'त्रि', rishi: 'ऋशि',
    // nasals follow the next consonant
    ganga: 'गङ्ग', sangha: 'सङ्घ', shankara: 'शङ्कर', pancha: 'पञ्च', anya: 'अन्य', kanyA: 'कन्या',
    icchati: 'इच्छति', gacchati: 'गच्छति', uchcha: 'उच्च',
    // capitals: retroflex, long vowels and signs
    Tha: 'ठ', Dha: 'ढ', paTha: 'पठ', pIThaH: 'पीठः', kuNDala: 'कुण्डल', kRiShNa: 'कृष्ण', saMskRita: 'संस्कृत',
    iShTa: 'इष्ट', ishta: 'इष्ट', krishna: 'क्रिष्ण', kshatra: 'क्षत्र', om: 'ॐ'
  };
  for (const [latin, expected] of Object.entries(cases)) assert.equal(tr(latin), expected, latin);
});

test('alternateRi gives the other reading only where one exists', () => {
  assert.equal(tr('kripa', { alternateRi: true }), 'कृप');
  assert.equal(tr('rishi', { alternateRi: true }), 'रिशि');
  assert.equal(tr('hari', { alternateRi: true }), 'हरि');
});

test('the first suggestion is a literal reading, not a longer word', () => {
  assert.equal(suggest('shri')[0], 'श्रि');
  assert.equal(suggest('patha')[0], 'पथ');
  assert.equal(suggest('paTha')[0], 'पठ');
  assert.equal(suggest('dharma')[0], 'धर्मः');
  assert.equal(suggest('Namaste')[0], 'नमस्ते');
  assert.equal(suggest('RAMA')[0], 'रामः');
});

test('offers both ri spellings, longer words, and the typed text last', () => {
  assert.ok(suggest('smriti').includes('स्मृति'));
  assert.ok(suggest('shant').includes('शान्तिः'));
  for (const word of ['shant', 'mantra', 'kripa', 'xyz']) {
    const list = suggest(word);
    assert.equal(list.at(-1), word);
    assert.ok(list.length <= 5);
  }
});

test('words that are Object.prototype properties do not throw', () => {
  assert.ok(suggest('constructor').length > 0);
});

test('every dictionary key can be reached', () => {
  for (const key of Object.keys(SANSKRIT_DICT)) assert.match(key, /^[a-z]+$/);
});
