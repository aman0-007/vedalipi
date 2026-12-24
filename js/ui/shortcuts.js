/**
 * Global file shortcuts.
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

/** @returns {'save' | 'open' | 'new' | null} */
export function getShortcutAction(e) {
  const mod = e.ctrlKey || e.metaKey;
  if (e.shiftKey) return null;
  if (mod && !e.altKey) {
    if (isLetterKey(e, 's')) return 'save';
    if (isLetterKey(e, 'o')) return 'open';
    // Browsers reserve Ctrl+N in tabs; it only reaches us in the installed app
    if (isLetterKey(e, 'n')) return 'new';
  }
  if (e.altKey && !mod && isLetterKey(e, 'n')) return 'new';
  return null;
}

export function bindFileShortcuts(fileManager, filenameInput) {
  window.addEventListener('keydown', (e) => {
    const action = getShortcutAction(e);
    if (!action) return;
    e.preventDefault();
    if (e.repeat) return;

    if (action === 'save') {
      // Commit a file name that is still being typed
      if (filenameInput && document.activeElement === filenameInput) {
        fileManager.setFileName(filenameInput.value);
      }
      fileManager.saveFile();
    } else if (action === 'open') {
      fileManager.promptOpenFile();
    } else {
      fileManager.createNewFile();
    }
  });
}
