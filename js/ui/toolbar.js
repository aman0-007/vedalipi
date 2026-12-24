/**
 * Toolbar & UI State Controller
 * Manages buttons, menus, stats displays, and Unicode inspector
 */

export class Toolbar {
  /**
   * @param {import('../editor/editor.js').SanskritEditor} editor 
   * @param {import('../files/file-manager.js').FileManager} fileManager 
   * @param {import('../keyboard/keyboard.js').VirtualKeyboard} keyboard 
   * @param {import('../settings.js').Settings} settings
   * @param {Object} domElements 
   * @param {import('../transliteration/suggestion-popup.js').PhoneticSuggester} [phoneticSuggester]
   */
  constructor(editor, fileManager, keyboard, settings, domElements, phoneticSuggester = null) {
    this.editor = editor;
    this.fileManager = fileManager;
    this.keyboard = keyboard;
    this.dom = domElements;
    this.phoneticSuggester = phoneticSuggester;

    this.settings = settings;
    this.systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

    this._init();
  }

  _init() {
    this._applyTheme();
    this.settings.onChange(() => this._applyTheme());
    this.systemTheme.addEventListener('change', () => this._applyTheme());
    this._bindEvents();
    this._updateStats();
    this._updateSaveBadge();
  }

  _applyTheme() {
    const choice = this.settings.get('theme');
    const theme = choice === 'system' ? (this.systemTheme.matches ? 'dark' : 'light') : choice;
    if (theme === this.currentTheme) return;
    this.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);

    if (this.dom.themeToggleBtn) {
      const isDark = theme === 'dark';
      this.dom.themeToggleBtn.setAttribute('title', isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme');
      this.dom.themeToggleBtn.innerHTML = isDark
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="5"></circle>
            <line x1="12" y1="1" x2="12" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="23"></line>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
            <line x1="1" y1="12" x2="3" y2="12"></line>
            <line x1="21" y1="12" x2="23" y2="12"></line>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
          </svg>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>`;
    }
  }

  _bindEvents() {
    // Filename editing
    this.dom.filenameInput?.addEventListener('change', (e) => {
      this.fileManager.setFileName(e.target.value);
    });

    // Undo / Redo
    this.dom.undoBtn?.addEventListener('click', () => {
      this.editor.undo();
    });

    this.dom.redoBtn?.addEventListener('click', () => {
      this.editor.redo();
    });

    // Keyboard toggle
    this.dom.kbToggleBtn?.addEventListener('click', () => {
      this.keyboard.toggle();
    });

    window.addEventListener('keyboard-visibility-changed', (e) => {
      this._updateKeyboardToggleBtn(e.detail.isVisible);
    });

    // Listen to editor changes
    this.editor.onChange(() => {
      this._updateStats();
    });

    // Listen to cursor changes
    this.editor.onCursorChange((ctx) => {
      this._updateCursorInfo(ctx);
    });

    // Listen to undo/redo history state
    this.editor.onHistoryChange(({ canUndo, canRedo }) => {
      if (this.dom.undoBtn) this.dom.undoBtn.disabled = !canUndo;
      if (this.dom.redoBtn) this.dom.redoBtn.disabled = !canRedo;
    });

    // Listen to file manager status
    this.fileManager.onStateChange(({ fileName, isDirty }) => {
      if (this.dom.filenameInput && this.dom.filenameInput.value !== fileName) {
        this.dom.filenameInput.value = fileName;
      }
      this._updateSaveBadge(isDirty);
    });

    // Phonetic Suggestions Toggle
    if (this.dom.phoneticToggleBtn && this.phoneticSuggester) {
      this.phoneticSuggester.onStateChange((isEnabled) => {
        this._updatePhoneticToggleBtn(isEnabled);
      });
      this._updatePhoneticToggleBtn(this.phoneticSuggester.enabled);
    }
  }

  toggleTheme() {
    this.settings.set('theme', this.currentTheme === 'dark' ? 'light' : 'dark');
  }

  async copy() {
    this._showCopyResult(await this._copyText());
  }

  /** @returns {Promise<boolean>} whether the text was copied */
  async _copyText() {
    try {
      await navigator.clipboard.writeText(this.editor.getText());
      return true;
    } catch {
      // Clipboard API unavailable (e.g. plain http): copy through a selection
      const { textarea } = this.editor;
      const { selectionStart, selectionEnd } = textarea;
      textarea.focus();
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.setSelectionRange(selectionStart, selectionEnd);
      return copied;
    }
  }

  _showCopyResult(copied) {
    const btn = this.dom.copyBtn;
    this.copyBtnContent ??= btn.innerHTML;
    btn.textContent = copied ? '✓ Copied' : '✗ Copy failed';
    clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => {
      btn.innerHTML = this.copyBtnContent;
    }, 1500);
  }

  _updatePhoneticToggleBtn(isEnabled) {
    if (!this.dom.phoneticToggleBtn) return;
    this.dom.phoneticMenuItem?.setAttribute('aria-checked', String(isEnabled));
    if (isEnabled) {
      this.dom.phoneticToggleBtn.classList.add('active');
      this.dom.phoneticToggleBtn.setAttribute('title', 'Phonetic Sanskrit Typing: Active (Type English words to suggest Sanskrit) — Shortcut: Ctrl+M');
    } else {
      this.dom.phoneticToggleBtn.classList.remove('active');
      this.dom.phoneticToggleBtn.setAttribute('title', 'Phonetic Sanskrit Typing: Disabled — Click or press Ctrl+M to enable');
    }
  }

  _updateKeyboardToggleBtn(isVisible) {
    if (!this.dom.kbToggleBtn) return;
    this.dom.kbToggleBtn.setAttribute('aria-pressed', String(isVisible));
    if (isVisible) {
      this.dom.kbToggleBtn.classList.add('btn-active');
    } else {
      this.dom.kbToggleBtn.classList.remove('btn-active');
    }
  }

  _updateSaveBadge(isDirty = this.fileManager.isDirty) {
    if (!this.dom.saveStatusBadge) return;
    this.dom.saveStatusBadge.title = isDirty
      ? 'Kept in this browser, but not saved as a file yet'
      : 'Saved';
    if (isDirty) {
      this.dom.saveStatusBadge.className = 'save-status-badge unsaved';
      this.dom.saveStatusBadge.innerHTML = `<span class="status-dot"></span><span class="status-text">Unsaved</span>`;
    } else {
      this.dom.saveStatusBadge.className = 'save-status-badge saved';
      this.dom.saveStatusBadge.innerHTML = `<span class="status-dot"></span><span class="status-text">Saved</span>`;
    }
  }

  _updateStats() {
    const { lines, words, characters } = this.editor.getMetrics();
    if (this.dom.statLines) this.dom.statLines.textContent = lines.toString();
    if (this.dom.statWords) this.dom.statWords.textContent = words.toString();
    if (this.dom.statChars) this.dom.statChars.textContent = characters.toString();
    if (this.dom.statBytes) {
      const bytes = this.fileManager.getSavedSize();
      this.dom.statBytes.textContent = bytes > 1024 
        ? (bytes / 1024).toFixed(1) + ' KB'
        : bytes + ' B';
    }
  }

  _updateCursorInfo(ctx) {
    if (this.dom.statCursor) {
      this.dom.statCursor.textContent = `Ln ${ctx.line}, Col ${ctx.col}`;
    }
    if (this.dom.statInspectChar) this.dom.statInspectChar.textContent = ctx.beforeCluster.trim();
    if (this.dom.statInspectCodes) {
      this.dom.statInspectCodes.textContent = ctx.inspectList.map(({ hex }) => hex).join(' ');
    }
  }
}
