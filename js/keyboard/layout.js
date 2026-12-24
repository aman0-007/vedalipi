/**
 * Layout of the virtual keyboard: main page, svara bar, long-press variants.
 */

// Ten columns, so keys stay wide enough on a phone
export const MAIN_ROWS = [
  ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ'],
  ['क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ'],
  ['ट', 'ठ', 'ड', 'ढ', 'ण', 'त', 'थ', 'द', 'ध', 'न'],
  ['प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'ऋ'],
  ['श', 'ष', 'स', 'ह', 'ळ', '\u094D', '\u0902', '\u0903', '।', '॥']
];

// Always visible; Alt+1 … Alt+9, Alt+0 type them in this order
export const SVARA_BAR = [
  '\u0951', '\u0952', '\u1CDA', '\u0951\u0951', '\uA8F3', '\u0901', 'ऽ', '\u1CF5', '\u1CF6', 'ॐ'
];

export const VOWEL_SIGNS = {
  'आ': '\u093E', 'इ': '\u093F', 'ई': '\u0940', 'उ': '\u0941', 'ऊ': '\u0942', 'ऋ': '\u0943',
  'ए': '\u0947', 'ऐ': '\u0948', 'ओ': '\u094B', 'औ': '\u094C'
};

// Shown when a key is held
export const VARIANTS = {
  'ए': ['ऎ', '\u0946', 'ऍ', '\u0945'],
  'ओ': ['ऒ', '\u094A', 'ऑ', '\u0949'],
  'ऋ': ['ॠ', '\u0944', 'ऌ', '\u0962', 'ॡ', '\u0963'],
  'क': ['क्ष', 'क्र', 'क्त'],
  'ग': ['ग्र', 'ग्न'],
  'च': ['च्च', 'च्छ'],
  'ज': ['ज्ञ', 'ज्य'],
  'त': ['त्र', 'त्त', 'त्य', 'त्व'],
  'द': ['द्य', 'द्व', 'द्ध', 'द्र'],
  'न': ['न्त', 'न्द', 'न्न', 'न्य'],
  'प': ['प्र', 'प्त'],
  'श': ['श्र', 'श्व', 'श्च'],
  'ष': ['ष्ट', 'ष्ठ', 'ष्ण'],
  'स': ['स्त', 'स्य', 'स्व', 'स्म'],
  'ह': ['ह्म', 'ह्य', 'ह्व'],
  'ळ': ['ळ्ह', 'ऴ'],
  '\u0902': ['\u0901', '\uA8F3', '\u0900'],
  '\u0903': ['\u1CF5', '\u1CF6'],
  '।': ['॥', '॰', 'ऽ'],
  '\u0951': ['\u1CDA', '\u1CDB', '\u0951\u0951', '\u1CD4'],
  '\u0952': ['\u1CDC', '\u1CDD', '\u1CDE', '\u1CDF', '\u1CD8']
};

/** Variants of a key; vowels also offer both of their forms explicitly */
export function getVariants(char) {
  const sign = VOWEL_SIGNS[char];
  return [...(sign ? [char, sign] : []), ...(VARIANTS[char] || [])];
}

const ENDS_IN_CONSONANT = /[\u0915-\u0939\u0958-\u095F\u0978-\u097F]\u093C?$/;

export const endsInConsonant = (text) => ENDS_IN_CONSONANT.test(text);

/** A vowel key gives the vowel sign after a consonant and the full letter elsewhere */
export function resolveVowel(before, vowel) {
  return (endsInConsonant(before) && VOWEL_SIGNS[vowel]) || vowel;
}

/** Show combining marks on a dotted circle */
export const toDisplay = (char) => (/^\p{M}/u.test(char) ? '◌' : '') + char;
