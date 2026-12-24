/**
 * Global shortcuts.
 */

/**
 * Match a letter key by its character, or by physical position when the active
 * layout is not Latin (e.g. a Devanagari InScript keyboard).
 */
export function isLetterKey(e, letter) {
  const key = (e.key || '').toLowerCase();
  if (/^[a-z]$/.test(key)) return key === letter;
  return e.code === `Key${letter.toUpperCase()}`;
}

/** @returns {'save' | 'open' | 'new' | 'find' | 'focusMode' | null} */
export function getShortcutAction(e) {
  const mod = e.ctrlKey || e.metaKey;
  if (e.shiftKey) return null;
  if (e.key === 'F9' && !mod && !e.altKey) return 'focusMode';
  if (mod && !e.altKey) {
    if (isLetterKey(e, 's')) return 'save';
    if (isLetterKey(e, 'o')) return 'open';
    if (isLetterKey(e, 'f')) return 'find';
    // Browsers reserve Ctrl+N in tabs; it only reaches us in the installed app
    if (isLetterKey(e, 'n')) return 'new';
  }
  if (e.altKey && !mod && isLetterKey(e, 'n')) return 'new';
  return null;
}

/** @param {Record<string, () => void>} actions */
export function bindShortcuts(actions) {
  window.addEventListener('keydown', (e) => {
    const action = getShortcutAction(e);
    // An open dialog has the keyboard to itself
    if (!action || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (!e.repeat) actions[action]();
  });
}
