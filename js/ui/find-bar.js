/**
 * Find & replace bar above the text
 */

import { findMatches, replaceMatches } from '../editor/search.js';

export class FindBar {
  /**
   * @param {import('../editor/editor.js').SanskritEditor} editor
   * @param {HTMLElement} bar
   * @param {HTMLElement} markerLayer element covering the textarea, for highlighting
   */
  constructor(editor, bar, markerLayer) {
    this.editor = editor;
    this.bar = bar;
    this.markerLayer = markerLayer;
    this.query = bar.querySelector('#findInput');
    this.replacement = bar.querySelector('#replaceInput');
    this.ignoreSvara = bar.querySelector('#findIgnoreSvara');
    this.count = bar.querySelector('#findCount');
    this.matches = [];
    this.index = -1;

    this.query.addEventListener('input', () => this._search(this.anchor));
    this.ignoreSvara.addEventListener('change', () => this._search(this.anchor));
    bar.addEventListener('click', (e) => {
      const action = e.target.closest('[data-find]')?.dataset.find;
      if (action) this[action]();
    });
    bar.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        this.close();
      } else if (e.key === 'Enter' && e.target === this.query) {
        e.preventDefault();
        if (e.shiftKey) this.previous();
        else this.next();
      } else if (e.key === 'Enter' && e.target === this.replacement) {
        e.preventDefault();
        this.replace();
      }
    });

    editor.onChange(() => {
      if (this.isOpen && !this.isReplacing) this._search(this.matches[this.index]?.start ?? this.anchor, false);
    });
    editor.textarea.addEventListener('scroll', () => this._drawMarker());
    new ResizeObserver(() => this._drawMarker()).observe(editor.textarea);
  }

  get isOpen() {
    return !this.bar.hidden;
  }

  open() {
    const { selectionStart, selectionEnd, value } = this.editor.textarea;
    const selected = value.slice(selectionStart, selectionEnd);
    this.anchor = selectionStart; // the search starts from the cursor
    this.bar.hidden = false;
    if (selected && !selected.includes('\n')) this.query.value = selected;
    this.query.focus();
    this.query.select();
    this._search(this.anchor);
  }

  close() {
    if (!this.isOpen) return;
    const match = this.matches[this.index];
    this.bar.hidden = true;
    this.matches = [];
    this._drawMarker();
    this.editor.focus();
    if (match) this.editor.textarea.setSelectionRange(match.start, match.end);
  }

  next() {
    this._goTo(this.index + 1);
  }

  previous() {
    this._goTo(this.index - 1);
  }

  replace() {
    const match = this.matches[this.index];
    if (!match) return;
    const text = this.replacement.value;
    this._edit(() => this.editor.replaceRange(match.start, match.end, text));
    this._search(match.start + text.length);
  }

  replaceAll() {
    if (!this.matches.length) return;
    const { value } = this.editor.textarea;
    const total = this.matches.length;
    this._edit(() => this.editor.replaceRange(0, value.length, replaceMatches(value, this.matches, this.replacement.value)));
    this._search(0);
    this.count.textContent = `${total} replaced`;
  }

  _edit(change) {
    this.isReplacing = true;
    change();
    this.isReplacing = false;
  }

  /** @param {number} from select the first match at or after this position */
  _search(from = 0, reveal = true) {
    this.matches = findMatches(this.editor.getText(), this.query.value, { ignoreSvara: this.ignoreSvara.checked });
    const index = this.matches.findIndex(({ start }) => start >= from);
    this._goTo(index === -1 ? 0 : index, reveal);
  }

  _goTo(index, reveal = true) {
    const total = this.matches.length;
    this.index = total ? (index + total) % total : -1;
    this.count.textContent = this.query.value ? `${this.index + 1} / ${total}` : '';
    this.bar.classList.toggle('no-match', !!this.query.value && total === 0);
    const match = this.matches[this.index];
    if (match && reveal) {
      this.anchor = match.start;
      this.editor.revealPosition(match.start, { center: true });
    }
    this._drawMarker();
  }

  /** A textarea does not show its selection while the find field has the focus */
  _drawMarker() {
    this.markerLayer.replaceChildren();
    const match = this.isOpen && this.matches[this.index];
    if (!match) return;
    const { editor } = this;
    const box = editor.textarea.getBoundingClientRect();
    const start = editor.getCaretCoordinates(match.start);
    const end = editor.getCaretCoordinates(match.end);
    const add = (left, right, top) => {
      const marker = document.createElement('div');
      marker.className = 'find-marker';
      marker.style.left = `${left - box.left}px`;
      marker.style.top = `${top - box.top}px`;
      marker.style.width = `${Math.max(4, right - left)}px`;
      marker.style.height = `${start.lineHeight}px`;
      this.markerLayer.append(marker);
    };
    if (Math.abs(start.top - end.top) < 2) {
      add(start.left, end.left, start.top);
    } else {
      // The match wraps onto the next row
      const { paddingLeft, paddingRight } = getComputedStyle(editor.textarea);
      add(start.left, box.right - parseFloat(paddingRight), start.top);
      add(box.left + parseFloat(paddingLeft), end.left, end.top);
    }
  }
}
