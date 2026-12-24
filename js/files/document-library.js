/**
 * Keeps every document in browser storage, autosaves the open one and lists the rest.
 * Each document has its own key, so tabs working on different documents never collide.
 */

import { DEFAULT_FORMAT } from './text-format.js';
import { listKeys, readJson, removeKey, writeJson } from '../storage.js';

const DOC_PREFIX = 'vedalipi_doc_';
const CURRENT_KEY = 'vedalipi_current_doc';
const OLD_DRAFT_KEY = 'vedalipi_draft_v1';
const MAX_SAVED_DOCS = 30;

/**
 * @typedef {{ id: string, text: string, fileName: string, isDirty: boolean,
 *   format: { eol: string, bom: boolean }, isSample?: boolean, updatedAt: number }} StoredDocument
 */

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** @returns {StoredDocument | null} */
function parseDocument(id, doc) {
  if (typeof doc?.text !== 'string' || typeof doc.fileName !== 'string') return null;
  return {
    id,
    text: doc.text,
    fileName: doc.fileName,
    isDirty: !!doc.isDirty,
    format: { ...DEFAULT_FORMAT, ...doc.format },
    isSample: !!doc.isSample,
    updatedAt: doc.updatedAt || 0
  };
}

export const getDocument = (id) => parseDocument(id, readJson(DOC_PREFIX + id));

/** Stored documents, most recently used first */
export function listDocuments() {
  return listKeys(DOC_PREFIX)
    .map((key) => getDocument(key.slice(DOC_PREFIX.length)))
    .filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Drop the oldest documents that also exist as saved files; unsaved work is never dropped */
export function pruneDocuments(currentId, max = MAX_SAVED_DOCS) {
  listDocuments()
    .filter((doc) => !doc.isDirty && doc.id !== currentId)
    .slice(max)
    .forEach((doc) => removeKey(DOC_PREFIX + doc.id));
}

export class DocumentLibrary {
  constructor(editor, fileManager, delay = 400) {
    this.editor = editor;
    this.fileManager = fileManager;
    this.delay = delay;
    this.id = newId();
    this.isSample = false;
    this.isStored = true; // whether the last save reached storage
    this.changedElsewhere = false;
    this.timer = null;
  }

  /** The document this tab had open, or the last one used in any tab */
  loadLast() {
    const oldDraft = parseDocument(newId(), readJson(OLD_DRAFT_KEY));
    if (oldDraft && writeJson(DOC_PREFIX + oldDraft.id, { ...oldDraft, updatedAt: Date.now() })) {
      writeJson(CURRENT_KEY, oldDraft.id);
      removeKey(OLD_DRAFT_KEY);
    }
    const id = readJson(CURRENT_KEY, null, 'sessionStorage') ?? readJson(CURRENT_KEY);
    return id ? getDocument(id) : null;
  }

  /** Begin autosaving; call once the first document is shown */
  start() {
    const schedule = () => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.save(), this.delay);
    };
    this.editor.onChange(schedule);
    this.fileManager.onStateChange(schedule);

    window.addEventListener('pagehide', () => this.flush());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flush();
    });
    // Closing is only a loss when the browser would not store the document
    window.addEventListener('beforeunload', (e) => {
      if (!this.flush() && this.fileManager.isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
    // Another tab edited this document: keep both versions instead of overwriting it
    window.addEventListener('storage', (e) => {
      if (e.key === DOC_PREFIX + this.id) this.changedElsewhere = true;
    });
  }

  /** @returns {boolean} whether the document is safely stored */
  save() {
    clearTimeout(this.timer);
    this.timer = null;
    if (this.changedElsewhere) {
      this.id = newId();
      this.changedElsewhere = false;
    }
    this.isStored = writeJson(DOC_PREFIX + this.id, {
      text: this.editor.getText(),
      fileName: this.fileManager.currentFileName,
      isDirty: this.fileManager.isDirty,
      format: this.fileManager.format,
      isSample: this.isSample,
      updatedAt: Date.now()
    });
    writeJson(CURRENT_KEY, this.id);
    writeJson(CURRENT_KEY, this.id, 'sessionStorage');
    return this.isStored;
  }

  /** Save now if a change is waiting */
  flush() {
    return this.timer === null ? this.isStored : this.save();
  }

  /** @returns {boolean} whether the open document may be replaced */
  leave() {
    const { isDirty } = this.fileManager;
    if (!this.flush() && isDirty
      && !window.confirm('This browser could not store your document. Discard its unsaved changes?')) {
      return false;
    }
    // Untouched samples and empty pages are not worth listing
    if (!isDirty && this.isSample) removeKey(DOC_PREFIX + this.id);
    if (this.editor.getText().trim() === '') removeKey(DOC_PREFIX + this.id);
    return true;
  }

  /** Autosave under this document's identity from now on */
  adopt({ id = newId(), isSample = false }) {
    this.id = id;
    this.isSample = isSample;
    this.changedElsewhere = false;
    pruneDocuments(id);
  }

  remove(id) {
    removeKey(DOC_PREFIX + id);
  }

  /** The open document was deleted: go on with an empty one */
  replaceDeleted() {
    clearTimeout(this.timer);
    this.adopt({});
    this.fileManager.restoreDocument({ text: '', fileName: 'untitled.txt' });
    this.save();
  }
}
