/**
 * Sanskrit/Vedic Text Editor Core Class
 * Handles raw Unicode content, line numbers gutter with exact baseline alignment,
 * undo/redo history, and metrics.
 */

import { insertAtCursor, getCursorContext, getSelectionRange, setSelectionRange } from './selection.js';
import { getCaretCoordinates } from '../transliteration/caret-position.js';

export class SanskritEditor {
  /**
   * @param {HTMLTextAreaElement} textarea 
   * @param {HTMLElement} gutterElement 
   * @param {Object} options 
   */
  constructor(textarea, gutterElement, options = {}) {
    this.textarea = textarea;
    this.gutter = gutterElement;
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
    this.options = Object.assign({
      minFontSize: 18,
      maxFontSize: 48,
      defaultFontSize: isMobile ? 24 : 26,
      maxHistory: 100
    }, options);

    this.fontSize = this.options.defaultFontSize;
    this.lineHeightRatio = 1.9;
    this.lineHeight = Math.round(this.fontSize * this.lineHeightRatio);
    this.baselineOffset = Math.max(1, Math.round((this.fontSize - 13) * 0.28));
    
    // History stack for programmatic and virtual keyboard undo/redo
    this.history = [];
    this.historyIndex = -1;
    this.historyDebounceTimer = null;
    this.isHistoryAction = false;

    // Line number gutter state
    this._rowHeights = [];
    this._heightCache = new Map();
    this._layoutKey = '';
    this._activeRow = null;

    // Listeners
    this.changeListeners = new Set();
    this.cursorListeners = new Set();
    this.historyListeners = new Set();

    this._init();
  }

  _init() {
    this.setFontSize(this.fontSize);

    // Initial snapshot
    this._saveHistorySnapshot(true);

    // Sync line numbers and gutter scroll
    this.textarea.addEventListener('scroll', () => this._syncScroll());
    window.addEventListener('resize', () => this.updateLineNumbers());

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        this.updateLineNumbers();
        this._notifyCursor();
      });
      ro.observe(this.textarea);
    }

    // Text widths change once the web fonts arrive
    document.fonts?.addEventListener?.('loadingdone', () => {
      this._layoutKey = '';
      this.updateLineNumbers();
    });

    // Input events
    this.textarea.addEventListener('input', () => {
      this.updateLineNumbers();
      if (!this.isHistoryAction) {
        this._queueHistorySnapshot();
      }
      this._notifyChange();
      this._notifyCursor();
    });

    // Cursor movement events
    ['keyup', 'mouseup', 'touchend', 'click', 'select'].forEach((evt) => {
      this.textarea.addEventListener(evt, () => {
        this._notifyCursor();
        this._highlightActiveLine();
      });
    });

    // Native key handling
    this.textarea.addEventListener('keydown', (e) => {
      if (e.defaultPrevented) return; // already handled, e.g. by the suggestion popup

      // Support Tab key indentation cleanly
      if (e.key === 'Tab') {
        e.preventDefault();
        insertAtCursor(this.textarea, '    ');
        this.updateLineNumbers();
      }
      // Handle Ctrl+Z / Ctrl+Y to ensure virtual keyboard insertions are also in undo stack
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        this._flushHistorySnapshot();
        if (this.canUndo()) {
          e.preventDefault();
          this.undo();
        }
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        this._flushHistorySnapshot();
        if (this.canRedo()) {
          e.preventDefault();
          this.redo();
        }
      }
    });

    this.updateLineNumbers();
  }

  /**
   * Get raw text exactly as typed / loaded (NO NORMALIZATION)
   * @returns {string}
   */
  getText() {
    return this.textarea.value;
  }

  /**
   * Set raw text without normalization and reset history
   * @param {string} text 
   * @param {boolean} resetHistory 
   */
  setText(text, resetHistory = true) {
    this._cancelHistorySnapshot();
    this.textarea.value = text;
    this.updateLineNumbers();

    if (resetHistory) {
      this.history = [];
      this.historyIndex = -1;
      this._saveHistorySnapshot(true);
    } else {
      this._saveHistorySnapshot(true);
    }

    this._notifyChange();
    this._notifyCursor();
  }

  /**
   * Insert text at the current cursor position
   * @param {string} char 
   */
  insertText(char) {
    insertAtCursor(this.textarea, char);
    this.revealPosition();
  }

  /**
   * Replace a range as one undo step, without moving the focus
   */
  replaceRange(start, end, text) {
    this._flushHistorySnapshot();
    this.textarea.setRangeText(text, start, end, 'end');
    this.textarea.dispatchEvent(new Event('input', { bubbles: true }));
    this._flushHistorySnapshot();
  }

  /**
   * Scroll so that a position is visible. Browsers only do this for typed keys,
   * not for text inserted by the virtual keyboard.
   */
  revealPosition(position = this.textarea.selectionStart, { center = false } = {}) {
    const { textarea, lineHeight } = this;
    const top = this.getCaretCoordinates(position).top - textarea.getBoundingClientRect().top;
    const above = top - 8;
    const below = top + lineHeight - textarea.clientHeight;
    if (above >= 0 && below <= 0) return;
    if (center) textarea.scrollTop += top - textarea.clientHeight / 3;
    else textarea.scrollTop += above < 0 ? above : below;
  }

  /**
   * Line numbers gutter update with exact pixel height and baseline synchronization.
   * Only lines not seen before are measured and only changed rows are touched, so
   * typing stays fast in long documents.
   */
  updateLineNumbers() {
    if (!this.gutter) return;
    const lines = this.textarea.value.split('\n');
    const heights = this._getLineHeights(lines);
    const rows = this.gutter.children;

    while (rows.length > lines.length) this.gutter.lastElementChild.remove();

    const added = document.createDocumentFragment();
    for (let i = 0; i < lines.length; i++) {
      if (i < this._rowHeights.length && i < rows.length) {
        if (this._rowHeights[i] !== heights[i]) rows[i].style.height = `${heights[i]}px`;
        continue;
      }
      if (i < rows.length) rows[i].remove(); // static placeholder row from the page
      const row = document.createElement('div');
      row.className = 'line-number';
      row.style.height = `${heights[i]}px`;
      const label = document.createElement('span');
      label.className = 'line-number-text';
      label.textContent = String(i + 1);
      row.appendChild(label);
      added.appendChild(row);
    }
    if (added.firstChild) this.gutter.appendChild(added);
    this._rowHeights = heights;

    this._syncScroll();
    this._highlightActiveLine();
  }

  /**
   * Rendered height of every line, measuring only those that may wrap
   * @param {string[]} lines
   * @returns {number[]}
   */
  _getLineHeights(lines) {
    const cs = window.getComputedStyle(this.textarea);
    const contentWidth = Math.max(
      50,
      this.textarea.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)
    );

    // Cached heights are only valid for one layout
    const layoutKey = [contentWidth, this.fontSize, this.lineHeight, cs.fontFamily, cs.letterSpacing].join('|');
    if (layoutKey !== this._layoutKey || this._heightCache.size > lines.length * 2 + 1000) {
      this._layoutKey = layoutKey;
      this._heightCache.clear();
    }

    // Upper bound on glyph width, so a line that could wrap is never skipped
    const maxCharWidth = this.fontSize * 1.4;
    const mayWrap = (line) => line.includes('\t') || line.length * maxCharWidth > contentWidth;
    const unmeasured = new Set();
    for (const line of lines) {
      if (mayWrap(line) && !this._heightCache.has(line)) unmeasured.add(line);
    }

    if (unmeasured.size > 0) {
      const mirror = this._getOrCreateMirror();
      Object.assign(mirror.style, {
        width: `${contentWidth}px`,
        fontSize: `${this.fontSize}px`,
        fontFamily: cs.fontFamily,
        fontWeight: cs.fontWeight,
        fontFeatureSettings: cs.fontFeatureSettings,
        textRendering: cs.textRendering,
        lineHeight: `${this.lineHeight}px`,
        letterSpacing: cs.letterSpacing,
        tabSize: cs.tabSize,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word'
      });

      const fragment = document.createDocumentFragment();
      for (const line of unmeasured) {
        const div = document.createElement('div');
        div.textContent = line;
        fragment.appendChild(div);
      }
      mirror.replaceChildren(fragment);

      let i = 0;
      for (const line of unmeasured) {
        this._heightCache.set(line, Math.max(this.lineHeight, mirror.children[i++].offsetHeight));
      }
      mirror.replaceChildren();
    }

    return lines.map((line) => this._heightCache.get(line) ?? this.lineHeight);
  }

  /**
   * Screen position of the caret, laying out only the line it is on
   * @param {number} position
   */
  getCaretCoordinates(position = this.textarea.selectionStart) {
    const before = this.textarea.value.substring(0, position);
    const start = before.lastIndexOf('\n') + 1;
    const lineIndex = before.split('\n').length - 1;
    let top = 0;
    for (let i = 0; i < lineIndex; i++) top += this._rowHeights[i] ?? this.lineHeight;
    return getCaretCoordinates(this.textarea, position, { start, top });
  }

  _getOrCreateMirror() {
    if (!this._mirror) {
      this._mirror = document.createElement('div');
      this._mirror.id = 'editorLineMirror';
      this._mirror.style.position = 'absolute';
      this._mirror.style.visibility = 'hidden';
      this._mirror.style.pointerEvents = 'none';
      this._mirror.style.left = '-9999px';
      this._mirror.style.top = '-9999px';
      this._mirror.style.boxSizing = 'border-box';
      document.body.appendChild(this._mirror);
    }
    return this._mirror;
  }

  _highlightActiveLine() {
    if (!this.gutter) return;
    const textBeforeCursor = this.textarea.value.substring(0, this.textarea.selectionStart);
    const active = this.gutter.children[textBeforeCursor.split('\n').length - 1];
    if (active === this._activeRow) return;
    this._activeRow?.classList.remove('active');
    active?.classList.add('active');
    this._activeRow = active;
  }

  _syncScroll() {
    if (!this.gutter) return;
    this.gutter.scrollTop = this.textarea.scrollTop;
  }

  /**
   * History Management (Undo / Redo)
   */
  _queueHistorySnapshot() {
    this._cancelHistorySnapshot();
    this.historyDebounceTimer = setTimeout(() => {
      this.historyDebounceTimer = null;
      this._saveHistorySnapshot();
    }, 250);
  }

  _cancelHistorySnapshot() {
    clearTimeout(this.historyDebounceTimer);
    this.historyDebounceTimer = null;
  }

  /** Record typing that is still waiting for the debounce, so undo cannot lose it */
  _flushHistorySnapshot() {
    if (this.historyDebounceTimer === null) return;
    this._cancelHistorySnapshot();
    this._saveHistorySnapshot();
  }

  _saveHistorySnapshot(immediate = false) {
    const val = this.textarea.value;
    const start = this.textarea.selectionStart;
    const end = this.textarea.selectionEnd;

    // Avoid duplicate state at top of stack
    if (this.historyIndex >= 0 && this.history[this.historyIndex]?.value === val) {
      return;
    }

    // Truncate any redo branch if we typed anew
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }

    this.history.push({ value: val, start, end });
    if (this.history.length > this.options.maxHistory) {
      this.history.shift();
    } else {
      this.historyIndex++;
    }

    this._notifyHistoryChange();
  }

  canUndo() {
    return this.historyIndex > 0;
  }

  canRedo() {
    return this.historyIndex < this.history.length - 1;
  }

  undo() {
    this._flushHistorySnapshot();
    if (!this.canUndo()) return;
    this.historyIndex--;
    const state = this.history[this.historyIndex];
    if (state) {
      this.isHistoryAction = true;
      this.textarea.value = state.value;
      setSelectionRange(this.textarea, state.start, state.end);
      this.updateLineNumbers();
      this._notifyChange();
      this._notifyCursor();
      this._notifyHistoryChange();
      this.isHistoryAction = false;
    }
  }

  redo() {
    this._flushHistorySnapshot();
    if (!this.canRedo()) return;
    this.historyIndex++;
    const state = this.history[this.historyIndex];
    if (state) {
      this.isHistoryAction = true;
      this.textarea.value = state.value;
      setSelectionRange(this.textarea, state.start, state.end);
      this.updateLineNumbers();
      this._notifyChange();
      this._notifyCursor();
      this._notifyHistoryChange();
      this.isHistoryAction = false;
    }
  }

  /**
   * Metrics calculation: Lines, Words, Characters
   */
  getMetrics() {
    const text = this.textarea.value;
    const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;

    // Words are separated by whitespace or dandas; verse numbers and lone marks do not count
    const words = text.split(/[\s।॥]+/).filter((word) => /\p{L}/u.test(word)).length;

    // Unicode code points count (handles astral plane and multi-byte properly)
    const characters = [...text].length;

    return { lines, words, characters };
  }

  /**
   * Font size adjustment with automatic line height and baseline recalculation
   */
  setFontSize(size) {
    this.fontSize = Math.min(Math.max(size, this.options.minFontSize), this.options.maxFontSize);
    this.lineHeight = Math.round(this.fontSize * this.lineHeightRatio);
    this.baselineOffset = Math.max(1, Math.round((this.fontSize - 13) * 0.28));

    this.textarea.style.fontSize = `${this.fontSize}px`;
    this.textarea.style.lineHeight = `${this.lineHeight}px`;
    this.textarea.style.setProperty('--line-height', `${this.lineHeight}px`);

    if (this.gutter) {
      this.gutter.style.setProperty('--line-height', `${this.lineHeight}px`);
      this.gutter.style.setProperty('--baseline-offset', `${this.baselineOffset}px`);
    }

    const editorContainer = this.textarea.closest('.editor-container');
    if (editorContainer) {
      editorContainer.style.setProperty('--line-height', `${this.lineHeight}px`);
      editorContainer.style.setProperty('--baseline-offset', `${this.baselineOffset}px`);
    }

    this.updateLineNumbers();
    this._notifyCursor();
  }

  /** @param {number} ratio line height as a multiple of the font size */
  setLineSpacing(ratio) {
    this.lineHeightRatio = ratio;
    this.setFontSize(this.fontSize);
  }

  /**
   * Focus textarea
   */
  focus() {
    this.textarea.focus();
  }

  /**
   * Subscribe to events
   */
  onChange(fn) {
    this.changeListeners.add(fn);
    return () => this.changeListeners.delete(fn);
  }

  onCursorChange(fn) {
    this.cursorListeners.add(fn);
    return () => this.cursorListeners.delete(fn);
  }

  onHistoryChange(fn) {
    this.historyListeners.add(fn);
    return () => this.historyListeners.delete(fn);
  }

  _notifyChange() {
    const metrics = this.getMetrics();
    this.changeListeners.forEach((fn) => fn(this.textarea.value, metrics));
  }

  _notifyCursor() {
    const context = getCursorContext(this.textarea);
    this.cursorListeners.forEach((fn) => fn(context));
    this._highlightActiveLine();
  }

  _notifyHistoryChange() {
    const canUndo = this.canUndo();
    const canRedo = this.canRedo();
    this.historyListeners.forEach((fn) => fn({ canUndo, canRedo }));
  }
}
