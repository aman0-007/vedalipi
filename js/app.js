/**
 * Sanskrit & Vedic Text Editor Entry Point
 * Bootstraps editor, file manager, virtual keyboard, and toolbar
 */

import { SanskritEditor } from './editor/editor.js';
import { FileManager } from './files/file-manager.js';
import { VirtualKeyboard } from './keyboard/keyboard.js';
import { Toolbar } from './ui/toolbar.js';
import { PhoneticSuggester } from './transliteration/suggestion-popup.js';
import { DocumentLibrary } from './files/document-library.js';
import { Settings } from './settings.js';
import { readJson, writeJson } from './storage.js';
import { DocumentsPanel } from './ui/documents-panel.js';
import { FindBar } from './ui/find-bar.js';
import { Menu, bindActions } from './ui/menu.js';
import { bindPinch } from './ui/pinch.js';
import { bindPrinting } from './ui/print.js';
import { SettingsPanel } from './ui/settings-panel.js';
import { bindShortcuts } from './ui/shortcuts.js';

const GUIDE_SEEN_KEY = 'vedalipi_guide_seen';

document.addEventListener('DOMContentLoaded', () => {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  if (isStandalone) {
    document.documentElement.style.touchAction = 'manipulation';
    document.body.style.overscrollBehavior = 'none';
  }

  // DOM references
  const textarea = document.getElementById('sanskritEditor');
  const lineGutter = document.getElementById('lineGutter');
  const keyboardContainer = document.getElementById('virtualKeyboard');
  const dropOverlay = document.getElementById('dropOverlay');
  const editorContainer = document.getElementById('editorContainer');
  const fileInput = document.getElementById('fileInput');
  const phoneticPopup = document.getElementById('phoneticPopup');
  const mobileCaret = document.getElementById('mobileCaret');

  if (!textarea || !lineGutter) {
    console.error('Core editor elements not found.');
    return;
  }

  const updateMobileCaret = () => {
    if (!mobileCaret || !window.matchMedia || !window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    requestAnimationFrame(() => {
      const position = textarea.selectionStart ?? textarea.value.length;
      const caret = editor.getCaretCoordinates(position);
      const wrapperRect = textarea.closest('.textarea-wrapper')?.getBoundingClientRect();

      if (!wrapperRect) {
        return;
      }

      mobileCaret.style.left = `${caret.left - wrapperRect.left + 2}px`;
      mobileCaret.style.top = `${caret.top - wrapperRect.top + 2}px`;
      mobileCaret.style.height = `${Math.max(caret.lineHeight || 24, 22)}px`;
      mobileCaret.classList.add('visible');
    });
  };

  // 1. Initialize Editor
  const isMobile = window.innerWidth <= 768 || window.innerHeight <= 500;
  const defaultFontSize = isMobile ? 18 : 26;

  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    textarea.style.caretColor = 'transparent';

    textarea.addEventListener('focus', updateMobileCaret);
    textarea.addEventListener('click', updateMobileCaret);
    textarea.addEventListener('keyup', updateMobileCaret);
    textarea.addEventListener('select', updateMobileCaret);
    textarea.addEventListener('scroll', updateMobileCaret);
  }

  const editor = new SanskritEditor(textarea, lineGutter, {
    defaultFontSize,
    minFontSize: 16,
    maxFontSize: 48
  });

  const settings = new Settings();
  const applySettings = () => {
    const fontSize = settings.get('fontSize') ?? defaultFontSize;
    const lineSpacing = settings.get('lineSpacing');
    if (fontSize !== editor.fontSize || lineSpacing !== editor.lineHeightRatio) {
      editor.fontSize = fontSize;
      editor.setLineSpacing(lineSpacing);
    }
    editorContainer.dataset.width = settings.get('pageWidth');
    editorContainer.classList.toggle('no-line-numbers', !settings.get('lineNumbers'));
  };
  applySettings();
  settings.onChange(applySettings);

  const setFontSize = (size) => {
    const { minFontSize, maxFontSize } = editor.options;
    settings.set('fontSize', Math.min(Math.max(size, minFontSize), maxFontSize));
  };
  bindPinch(textarea, () => editor.fontSize, setFontSize);

  // Also covers programmatic changes: undo, redo and virtual keys
  editor.onCursorChange(updateMobileCaret);

  // 2. Initialize File Manager
  const fileManager = new FileManager(editor, {
    fileInput,
    dropTarget: editorContainer,
    dropOverlay
  });

  // 3. Initialize Virtual Keyboard
  const keyboard = new VirtualKeyboard(keyboardContainer, editor, settings);

  // 4. Initialize Sanskrit Phonetic Suggester (Hinglish -> Sanskrit)
  const phoneticSuggester = new PhoneticSuggester(editor, phoneticPopup);

  // 5. Initialize Toolbar & UI
  const domElements = {
    undoBtn: document.getElementById('undoBtn'),
    redoBtn: document.getElementById('redoBtn'),
    phoneticToggleBtn: document.getElementById('phoneticToggleBtn'),
    kbToggleBtn: document.getElementById('kbToggleBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    phoneticMenuItem: document.getElementById('phoneticMenuItem'),
    copyBtn: document.getElementById('copyBtn'),
    filenameInput: document.getElementById('filenameInput'),
    saveStatusBadge: document.getElementById('saveStatusBadge'),
    statLines: document.getElementById('statLines'),
    statWords: document.getElementById('statWords'),
    statChars: document.getElementById('statChars'),
    statBytes: document.getElementById('statBytes'),
    statInspectChar: document.getElementById('statInspectChar'),
    statInspectCodes: document.getElementById('statInspectCodes'),
    statCursor: document.getElementById('statCursor')
  };

  const toolbar = new Toolbar(editor, fileManager, keyboard, settings, domElements, phoneticSuggester);

  const findBar = new FindBar(editor, document.getElementById('findBar'), document.getElementById('findMarkers'));
  const settingsPanel = new SettingsPanel(document.getElementById('settingsDialog'), settings, editor);
  const documentsPanel = new DocumentsPanel(document.getElementById('documentsDialog'), fileManager);
  const guide = document.getElementById('guideDialog');
  new Menu(document.getElementById('moreBtn'), document.getElementById('moreMenu'));
  bindPrinting(editor, fileManager, document.getElementById('printArea'));

  const setFocusMode = (isOn) => {
    document.body.classList.toggle('focus-mode', isOn);
    editor.focus();
  };
  // Escape leaves focus mode unless something else, like the suggestions, used it
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
      document.body.classList.remove('focus-mode');
    }
  });

  const actions = {
    new: () => { if (fileManager.createNewFile()) editor.focus(); },
    open: () => fileManager.promptOpenFile(),
    save: () => {
      // Commit a file name that is still being typed
      const { filenameInput } = domElements;
      if (document.activeElement === filenameInput) fileManager.setFileName(filenameInput.value);
      fileManager.saveFile();
    },
    documents: () => documentsPanel.open(),
    find: () => findBar.open(),
    copy: () => toolbar.copy(),
    print: () => window.print(),
    phonetic: () => phoneticSuggester.toggle(),
    zoomIn: () => setFontSize(editor.fontSize + 2),
    zoomOut: () => setFontSize(editor.fontSize - 2),
    theme: () => toolbar.toggleTheme(),
    focusMode: () => setFocusMode(!document.body.classList.contains('focus-mode')),
    settings: () => settingsPanel.open(),
    guide: () => guide.showModal()
  };
  bindActions(actions);
  bindShortcuts(actions);

  // Close a dialog with its button or by clicking beside it
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
  });

  // 6. Restore the last document, or load the initial Śrī Sūkta verse
  const initialVedicVerse = `ॐ हिर॑ण्यवर्णां॒ हरि॑णीं सु॒वर्ण॑रज॒तस्र॑जाम् ।
च॒न्द्रां हि॒रण्म॑यीं ल॒क्ष्मीं जात॑वेदो म॒ आव॑ह ॥ १ ॥

तां म॒ आव॑ह॒ जात॑वेदो ल॒क्ष्मीमन॑पगा॒मिनी॑म् ।
यस्यां॒ हिर॑ण्यं वि॒न्देयं॒ गामश्वं॒ पुरु॑षान॒हम् ॥ २ ॥`;

  const library = new DocumentLibrary(editor, fileManager);
  fileManager.library = library;
  const lastDocument = library.loadLast();
  const firstDocument = lastDocument ?? { text: initialVedicVerse, fileName: 'sri_suktam.txt', isSample: true };
  library.adopt(firstDocument);
  fileManager.restoreDocument(firstDocument);
  library.start();

  // Introduce the app once; skip it when we could not remember having done so
  if (!readJson(GUIDE_SEEN_KEY) && writeJson(GUIDE_SEEN_KEY, true)) guide.showModal();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch((error) => {
        console.warn('Service worker registration failed:', error);
      });
    });
  }

  // Expose to window for debugging if needed
  window.__sanskritEditor = editor;
  window.__fileManager = fileManager;
  window.__settings = settings;
  window.__virtualKeyboard = keyboard;
  window.__phoneticSuggester = phoneticSuggester;
});
