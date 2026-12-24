/**
 * File Manager for Sanskrit/Vedic Documents
 * Handles client-side UTF-8 text file loading, saving, and drag-and-drop
 * Strict requirement: ZERO Unicode normalization or modification.
 */

import { DEFAULT_FORMAT, decodeText, encodeText, normalizeFileName } from './text-format.js';

export class FileManager {
  /**
   * @param {import('../editor/editor.js').SanskritEditor} editor 
   * @param {Object} elements UI elements
   */
  constructor(editor, elements = {}) {
    this.editor = editor;
    this.elements = elements;
    this.currentFileName = 'vedic_document.txt';
    this.format = DEFAULT_FORMAT; // line endings and byte order mark of the file
    this.isDirty = false;
    this.listeners = new Set();

    this._init();
  }

  _init() {
    // When editor text changes, mark dirty
    this.editor.onChange(() => {
      this.setDirty(true);
    });

    // File input picker
    if (this.elements.fileInput) {
      this.elements.fileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) {
          this.loadFile(file);
        }
        // Reset input value so re-selecting same file triggers change
        this.elements.fileInput.value = '';
      });
    }

    // Drag and drop onto editor area
    if (this.elements.dropTarget && this.elements.dropOverlay) {
      this._setupDragAndDrop(this.elements.dropTarget, this.elements.dropOverlay);
    }
  }

  setDirty(dirty) {
    if (this.isDirty !== dirty) {
      this.isDirty = dirty;
      this._notify();
    }
  }

  setFileName(name) {
    this.currentFileName = normalizeFileName(name);
    this._notify();
  }

  /**
   * Replace the whole document state (initial text, drafts and opened files)
   */
  restoreDocument({ text, fileName, isDirty = false, format = DEFAULT_FORMAT }) {
    this.format = format;
    this.editor.setText(text, true);
    this.currentFileName = fileName;
    this.isDirty = isDirty;
    this._notify();
  }

  /**
   * Create a new document
   * @param {boolean} force bypass unsaved warning
   */
  createNewFile(force = false) {
    if (this.isDirty && !force) {
      const confirmDiscard = window.confirm('You have unsaved changes. Do you want to create a new file and discard current changes?');
      if (!confirmDiscard) return false;
    }

    this.restoreDocument({ text: '', fileName: 'untitled.txt' });
    return true;
  }

  /**
   * Open a built-in text
   * @returns {boolean} false when the user kept their unsaved changes
   */
  openSample({ id, content }) {
    if (this.isDirty && !window.confirm('You have unsaved changes. Discard them and open the sample text?')) {
      return false;
    }
    this.restoreDocument({ text: content, fileName: `${id}.txt` });
    return true;
  }

  /**
   * Trigger open file picker
   */
  promptOpenFile() {
    if (this.isDirty) {
      const confirmDiscard = window.confirm('You have unsaved changes. Do you want to open a new file and discard current changes?');
      if (!confirmDiscard) return;
    }

    if (this.elements.fileInput) {
      this.elements.fileInput.click();
    }
  }

  /**
   * Read a file without changing its characters. A file that is not Unicode text is
   * refused, because opening it would replace the unreadable bytes for good.
   * @param {File} file 
   */
  async loadFile(file) {
    if (!file) return;

    let buffer;
    try {
      buffer = await file.arrayBuffer();
    } catch {
      window.alert(`Error reading file "${file.name}".`);
      return;
    }

    try {
      const { text, format } = decodeText(buffer);
      this.restoreDocument({ text, fileName: file.name, format });
    } catch {
      window.alert(`"${file.name}" was not opened because it is not UTF-8 text. Please convert it to UTF-8 (Unicode) first.`);
    }
  }

  /** Size in bytes of the file as it would be saved */
  getSavedSize() {
    return new TextEncoder().encode(encodeText(this.editor.getText(), this.format)).length;
  }

  /**
   * Save / Download the current file as UTF-8 .txt
   */
  saveFile() {
    const rawText = encodeText(this.editor.getText(), this.format);

    // Create Blob strictly as UTF-8 text/plain
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = this.currentFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Some browsers read the URL only after this handler returns
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);

    this.setDirty(false);
    this._notify();
  }

  /**
   * Setup Drag and drop handling
   */
  _setupDragAndDrop(target, overlay) {
    let dragCounter = 0;
    const hasFiles = (e) => !!e.dataTransfer?.types.includes('Files');

    // A file dropped outside the editor must not make the browser leave the page
    ['dragover', 'drop'].forEach((type) => {
      window.addEventListener(type, (e) => {
        if (hasFiles(e)) e.preventDefault();
      });
    });

    // Dragging selected text is left to the browser
    const showOverlay = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      dragCounter++;
      overlay.classList.add('active');
    };

    const hideOverlay = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        overlay.classList.remove('active');
      }
    };

    target.addEventListener('dragenter', showOverlay);
    target.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
    });
    target.addEventListener('dragleave', hideOverlay);

    target.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      dragCounter = 0;
      overlay.classList.remove('active');

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        if (this.isDirty) {
          const confirmDiscard = window.confirm('You have unsaved changes. Discard and open dropped file?');
          if (!confirmDiscard) return;
        }
        this.loadFile(files[0]);
      }
    });
  }

  onStateChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify() {
    this.listeners.forEach((fn) => fn({
      fileName: this.currentFileName,
      isDirty: this.isDirty
    }));
  }
}
