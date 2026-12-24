/**
 * Draft autosave: keeps the current document in localStorage so that a reload,
 * crash or closed tab does not lose work.
 */

import { DEFAULT_FORMAT } from './text-format.js';

const DRAFT_KEY = 'vedalipi_draft_v1';

export class DraftStore {
  /**
   * @param {() => Storage} getStorage accessor, because reading `localStorage` itself can throw
   */
  constructor(getStorage = () => window.localStorage) {
    this.getStorage = getStorage;
  }

  /** @returns {{ text: string, fileName: string, isDirty: boolean, format: { eol: string, bom: boolean } } | null} */
  load() {
    try {
      const draft = JSON.parse(this.getStorage().getItem(DRAFT_KEY));
      if (!draft || typeof draft.text !== 'string' || typeof draft.fileName !== 'string') return null;
      return {
        text: draft.text,
        fileName: draft.fileName,
        isDirty: !!draft.isDirty,
        format: { ...DEFAULT_FORMAT, ...draft.format }
      };
    } catch {
      return null;
    }
  }

  /** @returns {boolean} false when the draft could not be stored (blocked or full) */
  save({ text, fileName, isDirty, format }) {
    try {
      this.getStorage().setItem(DRAFT_KEY, JSON.stringify({ text, fileName, isDirty, format }));
      return true;
    } catch (err) {
      console.warn('Could not autosave draft:', err);
      return false;
    }
  }
}

/**
 * Autosave after every change, and immediately when the page is hidden or closed.
 */
export function startAutosave(editor, fileManager, store, delay = 400) {
  let timer = null;

  const flush = () => {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
    store.save({
      text: editor.getText(),
      fileName: fileManager.currentFileName,
      isDirty: fileManager.isDirty,
      format: fileManager.format
    });
  };

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  };

  editor.onChange(schedule);
  fileManager.onStateChange(schedule);

  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  // The draft slot is shared between tabs, so still warn before unsaved work is closed
  window.addEventListener('beforeunload', (e) => {
    flush();
    if (fileManager.isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}
