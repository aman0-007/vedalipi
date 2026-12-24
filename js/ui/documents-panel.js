/**
 * Documents dialog: everything kept in this browser, plus the sample texts
 */

import { VEDIC_SAMPLE_TEXTS } from '../data/vedic-svara.js';
import { getDocument, listDocuments } from '../files/document-library.js';

function element(tag, className, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

export class DocumentsPanel {
  /**
   * @param {HTMLDialogElement} dialog
   * @param {import('../files/file-manager.js').FileManager} fileManager
   */
  constructor(dialog, fileManager) {
    this.dialog = dialog;
    this.fileManager = fileManager;
    this.list = dialog.querySelector('#documentList');
    this.dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

    const samples = dialog.querySelector('#sampleList');
    VEDIC_SAMPLE_TEXTS.forEach((sample) => {
      const button = element('button', 'doc-open');
      button.type = 'button';
      button.dataset.sample = sample.id;
      button.append(element('span', 'doc-name devanagari', sample.title));
      button.addEventListener('click', () => {
        if (fileManager.openSample(sample)) dialog.close();
      });
      const item = element('li', 'doc-item');
      item.append(button);
      samples.append(item);
    });
  }

  open() {
    this.fileManager.library.flush();
    this._render();
    this.dialog.showModal();
  }

  _render() {
    const { library } = this.fileManager;
    const docs = listDocuments().filter((doc) => doc.id === library.id || doc.text.trim() !== '');
    this.list.replaceChildren(...docs.map((doc) => this._item(doc, doc.id === library.id)));
    this.dialog.querySelector('#documentsEmpty').hidden = docs.length > 0;
  }

  _item(doc, isCurrent) {
    const firstLine = doc.text.split('\n').find((line) => line.trim()) ?? 'Empty document';

    const open = element('button', 'doc-open');
    open.type = 'button';
    const head = element('span', 'doc-head');
    head.append(element('span', 'doc-name', doc.fileName));
    if (isCurrent) head.append(element('span', 'doc-tag', 'Open now'));
    if (doc.isDirty) head.append(element('span', 'doc-tag unsaved', 'Not saved as file'));
    open.append(
      head,
      element('span', 'doc-snippet devanagari', firstLine.slice(0, 80)),
      element('span', 'doc-date', this.dateFormat.format(doc.updatedAt))
    );
    open.addEventListener('click', () => {
      const stored = getDocument(doc.id);
      if (isCurrent || !stored || this.fileManager.openDocument(stored)) this.dialog.close();
    });

    const remove = element('button', 'btn btn-icon doc-delete', '✕');
    remove.type = 'button';
    remove.title = `Delete ${doc.fileName}`;
    remove.setAttribute('aria-label', remove.title);
    remove.addEventListener('click', () => {
      if (doc.text.trim() && !window.confirm(`Delete "${doc.fileName}" from this browser? This cannot be undone.`)) return;
      const { library } = this.fileManager;
      library.remove(doc.id);
      if (isCurrent) library.replaceDeleted();
      this._render();
    });

    const item = element('li', `doc-item${isCurrent ? ' current' : ''}`);
    item.append(open, remove);
    return item;
  }
}
