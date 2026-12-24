/**
 * Text search that can look past Vedic accents: अग्नि also finds अ॒ग्नि.
 */

// Tone marks only; anusvara, visarga and candrabindu are part of the spelling
const SVARA = /[\u0951-\u0954\u1CD0-\u1CD2\u1CD4-\u1CE8\u1CED\u1CF4\u1CF7-\u1CF9\uA8E0-\uA8F1]/;

/**
 * @param {string} text
 * @param {string} query
 * @param {{ ignoreSvara?: boolean }} [options]
 * @returns {Array<{ start: number, end: number }>} non-overlapping matches
 */
export function findMatches(text, query, { ignoreSvara = false } = {}) {
  let haystack = text;
  let needle = query;
  let positions = null; // index in haystack -> index in text

  if (ignoreSvara) {
    const kept = [];
    positions = [];
    for (let i = 0; i < text.length; i++) {
      if (SVARA.test(text[i])) continue;
      kept.push(text[i]);
      positions.push(i);
    }
    haystack = kept.join('');
    needle = [...query].filter((char) => !SVARA.test(char)).join('');
  }
  if (!needle) return [];

  const matches = [];
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) {
    let start = at;
    let end = at + needle.length;
    if (positions) {
      start = positions[at];
      end = positions[end - 1] + 1;
      // Accents on the last letter belong to the match
      while (end < text.length && SVARA.test(text[end])) end++;
    }
    matches.push({ start, end });
  }
  return matches;
}

export function replaceMatches(text, matches, replacement) {
  let result = '';
  let last = 0;
  for (const { start, end } of matches) {
    result += text.slice(last, start) + replacement;
    last = end;
  }
  return result + text.slice(last);
}
