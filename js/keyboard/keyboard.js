/**
 * Sanskrit and Vedic Virtual Keyboard Component
 * Data-driven; types into the editor, or into a focused field marked `data-vk`.
 */

import { VOWELS, CONSONANT_GROUPS, MATRAS, SANSKRIT_SIGNS, DEVANAGARI_DIGITS } from '../data/devanagari.js';
import { VEDIC_SVARA_MARKS } from '../data/vedic-svara.js';
import { insertAtCursor } from '../editor/selection.js';
import { readJson, writeJson } from '../storage.js';
import { MAIN_ROWS, SVARA_BAR, VOWEL_SIGNS, endsInConsonant, getVariants, resolveVowel, toDisplay } from './layout.js';

const USAGE_KEY = 'vedalipi_mark_usage';
const LONG_PRESS_MS = 380;
const REPEAT_DELAY_MS = 420;
const REPEAT_MS = 55;
const DOCKS = ['bottom', 'side', 'float'];

const PAGES = [
  { id: 'main', label: 'अक्षराणि', hint: 'Letters' },
  { id: 'vedic', label: 'वैदिक', hint: 'Vedic marks' },
  { id: 'signs', label: '१२३', hint: 'Numerals, signs and conjuncts' },
  { id: 'all', label: 'सर्वम्', hint: 'All keys' }
];

const KEY_INFO = new Map(
  [
    ...VOWELS, ...CONSONANT_GROUPS.flatMap((group) => group.items),
    ...MATRAS, ...SANSKRIT_SIGNS, ...DEVANAGARI_DIGITS, ...VEDIC_SVARA_MARKS
  ].map((item) => [item.char, item])
);

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

function keyTitle(char) {
  const info = KEY_INFO.get(char);
  if (!info) return char;
  return `${info.name} (${info.code})${info.description ? ` - ${info.description}` : ''}`;
}

export class VirtualKeyboard {
  /**
   * @param {HTMLElement} containerElement
   * @param {import('../editor/editor.js').SanskritEditor} editor
   * @param {import('../settings.js').Settings} settings
   */
  constructor(containerElement, editor, settings) {
    this.container = containerElement;
    this.editor = editor;
    this.settings = settings;
    this.currentCategory = 'main';
    this.isVisible = true;
    this.presses = new Map(); // pointerId -> key being pressed
    this.showsVowelSigns = false;

    this._init();
  }

  _init() {
    this.render();
    this._createOverlays();
    this._bindKeys();
    this._bindResizer();
    this._bindFloating();
    this._syncInputMode();

    this.applyLayout();
    this.settings.onChange(() => this.applyLayout());
    window.addEventListener('resize', () => this.applyLayout());
    this.editor.onCursorChange(() => this._updateVowelKeys());
  }

  toggle() {
    if (this.isVisible) this.hide();
    else this.show();
    return this.isVisible;
  }

  show() {
    this.isVisible = true;
    this.container.classList.remove('hidden');
    this._visibilityChanged();
    // Opening it may have covered the line being edited
    requestAnimationFrame(() => this.editor.revealPosition());
  }

  hide() {
    this.isVisible = false;
    this.container.classList.add('hidden');
    this._closeVariants();
    this._visibilityChanged();
  }

  _visibilityChanged() {
    this._syncInputMode();
    window.dispatchEvent(new CustomEvent('keyboard-visibility-changed', { detail: { isVisible: this.isVisible } }));
  }

  /**
   * On touch devices only one keyboard should show: the system keyboard is
   * suppressed while this one is open and available again once it is hidden.
   */
  _syncInputMode() {
    const mode = this.isVisible ? 'none' : 'text';
    this.editor.textarea.setAttribute('inputmode', mode);
    document.querySelectorAll('[data-vk]').forEach((field) => field.setAttribute('inputmode', mode));
  }

  setCategory(category) {
    this.currentCategory = category;
    this.container.querySelectorAll('.kb-tab-btn').forEach((tab) => {
      const isActive = tab.dataset.cat === category;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-pressed', String(isActive));
    });
    this._renderKeys();
  }

  /* ------------------------------------------------------------------ Rendering */

  render() {
    this.container.innerHTML = `
      <div class="kb-resizer" role="separator" tabindex="0" aria-label="Resize keyboard" title="Drag to resize, double-click to reset"></div>

      <div class="keyboard-header">
        <div class="keyboard-tabs" id="kbTabs">
          ${PAGES.map(({ id, label, hint }) => `
            <button type="button" class="kb-tab-btn" data-cat="${id}" title="${hint}" aria-label="${hint}">${label}</button>`).join('')}
        </div>
        <div class="keyboard-controls">
          <button type="button" class="btn btn-icon" id="kbDockBtn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2"></rect><path class="dock-bottom" d="M3 14h18"></path><path class="dock-side" d="M14 4v16"></path><path class="dock-float" d="M8 10h8v5H8z"></path>
            </svg>
          </button>
          <button type="button" class="btn btn-icon" id="kbCloseBtn" title="Hide Keyboard" aria-label="Hide Keyboard">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>

      <div class="quick-vedic-bar" id="quickVedicBar">
        ${SVARA_BAR.map((char, i) => this._keyHtml(char, 'quick-key', (i + 1) % 10)).join('')}
      </div>

      <div class="keyboard-body" id="kbBody"></div>

      <div class="keyboard-action-row" id="kbActionRow">
        <button type="button" class="kb-action-key" id="kbViramaKey" data-char="\u094D" title="Virāma / Halanta (्) - suppress vowel">
          <span class="action-key-symbol">◌्</span>
          <span class="action-key-label">हलन्त</span>
        </button>
        <button type="button" class="kb-action-key kb-action-space" id="kbSpaceKey" data-char=" " title="Insert Space">
          <span aria-hidden="true">␣</span>
          <span>Space</span>
        </button>
        <button type="button" class="kb-action-key" id="kbBackspaceKey" data-act="backspace" title="Backspace (hold to keep deleting)" aria-label="Backspace">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM18 9l-6 6M12 9l6 6"></path>
          </svg>
          <span class="action-key-label">Backspace</span>
        </button>
        <button type="button" class="kb-action-key" id="kbEnterKey" data-act="enter" title="New Line" aria-label="Enter">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m9 10-5 5 5 5M20 4v7a4 4 0 0 1-4 4H4"></path>
          </svg>
          <span class="action-key-label">Enter</span>
        </button>
      </div>
    `;

    this.container.querySelector('#kbTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.kb-tab-btn');
      if (tab) this.setCategory(tab.dataset.cat);
    });
    this.container.querySelector('#kbCloseBtn').addEventListener('click', () => this.hide());
    this.container.querySelector('#kbDockBtn').addEventListener('click', () => {
      const next = DOCKS[(DOCKS.indexOf(this.settings.get('keyboardDock')) + 1) % DOCKS.length];
      this.settings.set('keyboardDock', next);
    });

    this.setCategory(this.currentCategory);
  }

  _keyHtml(char, className = '', altDigit = null) {
    const display = toDisplay(char);
    const isMark = display !== char;
    return `
      <button type="button" class="kb-key ${className}" data-char="${char}"
              ${getVariants(char).length ? 'data-variants' : ''}
              title="${keyTitle(char)}${altDigit === null ? '' : ` — Alt+${altDigit}`}">
        <span class="key-char ${isMark ? 'combining-char' : ''}">${display}</span>
        ${altDigit === null ? '' : `<span class="key-shortcut" aria-hidden="true">${altDigit}</span>`}
      </button>`;
  }

  _sectionHtml(title, chars, className = '') {
    return `
      <div class="key-section">
        <div class="key-section-header">${title}</div>
        <div class="key-grid ${className}">${chars.map((char) => this._keyHtml(char)).join('')}</div>
      </div>`;
  }

  _renderKeys() {
    const body = this.container.querySelector('#kbBody');
    const chars = (items) => items.map((item) => item.char);
    const section = (title, items) => this._sectionHtml(title, chars(items));

    const vedic = () => {
      const frequent = this._frequentMarks();
      return (frequent.length ? this._sectionHtml('Most used', frequent) : '')
        + section('वैदिक स्वराः (Vedic Tone Marks)', VEDIC_SVARA_MARKS);
    };
    const signs = () => section('अङ्काः (Numerals)', DEVANAGARI_DIGITS)
      + section('चिह्नानि (Signs & Punctuation)', SANSKRIT_SIGNS)
      + CONSONANT_GROUPS.slice(-2).map((group) => section(group.group, group.items)).join('')
      + section('मात्राः (Vowel Signs)', MATRAS)
      + section('स्वराः (Vowels)', VOWELS);

    const pages = {
      main: () => `<div class="kb-main">${MAIN_ROWS.flat().map((char) => this._keyHtml(char)).join('')}</div>`,
      vedic,
      signs,
      all: () => vedic()
        + CONSONANT_GROUPS.slice(0, -2).map((group) => section(group.group, group.items)).join('')
        + signs()
    };
    body.innerHTML = pages[this.currentCategory]();
    body.classList.toggle('is-main', this.currentCategory === 'main');
    body.scrollTop = 0;

    this.showsVowelSigns = false;
    this._updateVowelKeys();
  }

  /** Show on the vowel keys what they will type at the cursor */
  _updateVowelKeys() {
    const { textarea } = this.editor;
    const before = textarea.value.slice(Math.max(0, textarea.selectionStart - 2), textarea.selectionStart);
    const showSigns = this.settings.get('smartVowels') && endsInConsonant(before);
    if (showSigns === this.showsVowelSigns) return;
    this.showsVowelSigns = showSigns;

    this.container.querySelectorAll('.kb-main .kb-key').forEach((key) => {
      const sign = VOWEL_SIGNS[key.dataset.char];
      if (!sign) return;
      const label = key.querySelector('.key-char');
      label.textContent = showSigns ? toDisplay(sign) : key.dataset.char;
      label.classList.toggle('combining-char', showSigns);
    });
  }

  /* ------------------------------------------------------------------ Typing */

  /** The find bar has fields this keyboard can type into as well */
  _focusedField() {
    const active = document.activeElement;
    return active?.matches('input[data-vk]') ? active : null;
  }

  insert(char) {
    const field = this._focusedField();
    if (field) insertAtCursor(field, char);
    else this.editor.insertText(char);
    this._countUsage(char);
  }

  _pressKey(key) {
    if (key.dataset.act === 'backspace') return this._backspace();
    if (key.dataset.act === 'enter') return this._enter();

    let { char } = key.dataset;
    // Only the main page is smart; the other pages type exactly what they show
    if (this.settings.get('smartVowels') && key.closest('.kb-main')) {
      const target = this._focusedField() || this.editor.textarea;
      char = resolveVowel(target.value.slice(0, target.selectionStart), char);
    }
    this.insert(char);
  }

  _enter() {
    const field = this._focusedField();
    if (field) field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    else this.editor.insertText('\n');
  }

  /** Delete the selection or one code point, so marks can be removed one by one */
  _backspace() {
    const target = this._focusedField() || this.editor.textarea;
    const { selectionStart: start, selectionEnd: end, value } = target;
    if (start === end && start === 0) return;
    const from = start !== end ? start : start - [...value.slice(Math.max(0, start - 2), start)].at(-1).length;
    target.setRangeText('', from, end, 'end');
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus();
    if (target === this.editor.textarea) this.editor.revealPosition();
  }

  /** Vedic marks that are not on the main page or svara bar, most used first */
  _frequentMarks() {
    const usage = readJson(USAGE_KEY, {});
    return Object.keys(usage)
      .filter((char) => KEY_INFO.has(char))
      .sort((a, b) => usage[b] - usage[a])
      .slice(0, 10);
  }

  _countUsage(char) {
    if (!KEY_INFO.has(char) || SVARA_BAR.includes(char) || MAIN_ROWS.flat().includes(char)) return;
    if (!VEDIC_SVARA_MARKS.some((mark) => mark.char === char)) return;
    const usage = readJson(USAGE_KEY, {});
    writeJson(USAGE_KEY, { ...usage, [char]: (usage[char] || 0) + 1 });
  }

  /* ------------------------------------------------------------------ Pointer handling */

  _bindKeys() {
    // Keep the caret and selection in the field being typed into
    this.container.addEventListener('mousedown', (e) => {
      if (!e.target.closest('.kb-resizer')) e.preventDefault();
    });
    this.container.addEventListener('contextmenu', (e) => {
      const key = e.target.closest('.kb-key');
      if (!key) return;
      e.preventDefault();
      if (e.pointerType === 'mouse') this._openVariants(key);
    });

    this.container.addEventListener('pointerdown', (e) => {
      const key = e.target.closest('[data-char], [data-act]');
      if (key && e.button === 0) this._pressStart(key, e);
    });
    window.addEventListener('pointermove', (e) => this._pressMove(e));
    window.addEventListener('pointerup', (e) => this._pressEnd(e));
    window.addEventListener('pointercancel', (e) => this._pressCancel(e.pointerId));

    // Keyboard and assistive technology activate a key without pointer events
    this.container.addEventListener('click', (e) => {
      const key = e.target.closest('[data-char], [data-act]');
      if (!key) return;
      const fromPointer = e.detail !== 0 && this.lastPointer?.key === key && performance.now() - this.lastPointer.time < 1000;
      if (!fromPointer) this._pressKey(key);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.variants.classList.contains('visible')) {
        e.preventDefault();
        this._closeVariants();
        return;
      }
      const digit = /^Digit(\d)$/.exec(e.code)?.[1];
      if (!digit || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (document.activeElement !== this.editor.textarea && !this._focusedField()) return;
      e.preventDefault();
      this.insert(SVARA_BAR[(Number(digit) + 9) % 10]);
    });
  }

  _pressStart(key, e) {
    this._closeVariants();
    // Typing with two thumbs: the next key completes the one still held
    for (const press of this.presses.values()) this._commit(press);

    const press = { key, pointerId: e.pointerId, isDone: false, timer: null };
    this.presses.set(e.pointerId, press);
    this.lastPointer = { key, time: performance.now() };
    key.classList.add('pressed');

    if (e.pointerType === 'touch' && this.settings.get('keyFeedback')) {
      navigator.vibrate?.(8);
      this._showPreview(key);
    }

    if (key.dataset.act === 'backspace') {
      press.isDone = true;
      this._backspace();
      const repeat = () => {
        this._backspace();
        press.timer = setTimeout(repeat, REPEAT_MS);
      };
      press.timer = setTimeout(repeat, REPEAT_DELAY_MS);
    } else if (key.hasAttribute('data-variants')) {
      press.timer = setTimeout(() => {
        press.isDone = true;
        press.choosesVariant = true;
        this._hidePreview();
        this._openVariants(key);
      }, LONG_PRESS_MS);
    }
  }

  _pressMove(e) {
    const press = this.presses.get(e.pointerId);
    if (!press) return;
    if (press.choosesVariant) {
      this._highlightVariant(this._variantAt(e));
      return;
    }
    // Sliding off a key cancels it
    const box = press.key.getBoundingClientRect();
    const slack = 10;
    if (e.clientX < box.left - slack || e.clientX > box.right + slack
      || e.clientY < box.top - slack || e.clientY > box.bottom + slack) {
      this._pressCancel(e.pointerId);
    }
  }

  _pressEnd(e) {
    const press = this.presses.get(e.pointerId);
    if (!press) return;
    if (press.choosesVariant) {
      // Released on the key itself: leave the choices open to be tapped
      const variant = this._variantAt(e);
      if (variant) this._chooseVariant(variant);
    } else {
      this._commit(press);
    }
    this._release(press);
  }

  _pressCancel(pointerId) {
    const press = this.presses.get(pointerId);
    if (press) this._release(press);
  }

  _commit(press) {
    clearTimeout(press.timer);
    if (press.isDone) return;
    press.isDone = true;
    this._pressKey(press.key);
  }

  _release(press) {
    clearTimeout(press.timer);
    press.key.classList.remove('pressed');
    this.lastPointer = { key: press.key, time: performance.now() };
    this.presses.delete(press.pointerId);
    this._hidePreview();
  }

  /* ------------------------------------------------------------------ Preview and variants */

  _createOverlays() {
    this.preview = document.createElement('div');
    this.preview.className = 'kb-preview';
    this.preview.setAttribute('aria-hidden', 'true');

    this.variants = document.createElement('div');
    this.variants.className = 'kb-variants';
    this.variants.setAttribute('role', 'group');
    this.variants.setAttribute('aria-label', 'Key variants');
    this.variants.addEventListener('mousedown', (e) => e.preventDefault());
    this.variants.addEventListener('click', (e) => {
      const variant = e.target.closest('[data-variant]');
      if (variant) this._chooseVariant(variant);
    });
    document.body.append(this.preview, this.variants);

    document.addEventListener('pointerdown', (e) => {
      if (!this.variants.contains(e.target)) this._closeVariants();
    }, true);
  }

  /** Place an overlay above a key, inside the window */
  _placeAbove(overlay, key) {
    const box = key.getBoundingClientRect();
    const left = clamp(box.left + box.width / 2 - overlay.offsetWidth / 2, 6, window.innerWidth - overlay.offsetWidth - 6);
    overlay.style.left = `${left}px`;
    overlay.style.top = `${Math.max(6, box.top - overlay.offsetHeight - 8)}px`;
  }

  _showPreview(key) {
    const label = key.querySelector('.key-char');
    if (!label) return;
    this.preview.textContent = label.textContent;
    this.preview.classList.add('visible');
    this._placeAbove(this.preview, key);
  }

  _hidePreview() {
    this.preview.classList.remove('visible');
  }

  _openVariants(key) {
    const chars = getVariants(key.dataset.char);
    if (!chars.length) return;
    this.variants.innerHTML = chars.map((char) => `
      <button type="button" class="kb-variant" data-variant="${char}" title="${keyTitle(char)}">${toDisplay(char)}</button>`).join('');
    this.variants.classList.add('visible');
    this._placeAbove(this.variants, key);
  }

  _closeVariants() {
    this.variants?.classList.remove('visible');
  }

  _variantAt(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-variant]') ?? null;
  }

  _highlightVariant(variant) {
    this.variants.querySelectorAll('[data-variant]').forEach((el) => el.classList.toggle('active', el === variant));
  }

  _chooseVariant(variant) {
    this._closeVariants();
    this.insert(variant.dataset.variant);
  }

  /* ------------------------------------------------------------------ Size and position */

  /** Small screens decide the position themselves; the choice applies to large ones */
  getDock() {
    const isLandscapePhone = window.innerHeight <= 500 && window.innerWidth >= 560 && window.innerWidth > window.innerHeight;
    if (isLandscapePhone) return 'side';
    return window.innerWidth <= 860 ? 'bottom' : this.settings.get('keyboardDock');
  }

  applyLayout() {
    const dock = this.getDock();
    this.dock = dock;
    this.container.parentElement.dataset.dock = dock;
    this.container.querySelector('.kb-resizer').setAttribute('aria-orientation', dock === 'side' ? 'vertical' : 'horizontal');

    const next = DOCKS[(DOCKS.indexOf(dock) + 1) % DOCKS.length];
    const dockBtn = this.container.querySelector('#kbDockBtn');
    const label = { bottom: 'Dock keyboard at the bottom', side: 'Dock keyboard at the side', float: 'Float the keyboard' }[next];
    dockBtn.title = label;
    dockBtn.setAttribute('aria-label', label);
    dockBtn.dataset.next = next;

    const { style } = this.container;
    const setSize = (name, value, max) => {
      if (value === null) style.removeProperty(name);
      else style.setProperty(name, `${clamp(value, 220, max)}px`);
    };
    setSize('--keyboard-height', this.settings.get('keyboardHeight'), window.innerHeight * 0.7);
    setSize('--keyboard-width', this.settings.get('keyboardWidth'), window.innerWidth * 0.6);

    const position = dock === 'float' ? this.settings.get('keyboardPosition') : null;
    if (position) this._moveTo(position);
    else {
      style.removeProperty('left');
      style.removeProperty('bottom');
    }
    this._updateVowelKeys();
  }

  _moveTo({ left, bottom }) {
    const { offsetWidth, offsetHeight, style } = this.container;
    style.left = `${clamp(left, 0, window.innerWidth - offsetWidth)}px`;
    style.bottom = `${clamp(bottom, 0, window.innerHeight - offsetHeight)}px`;
  }

  _bindResizer() {
    const resizer = this.container.querySelector('.kb-resizer');
    const sizeName = () => (this.dock === 'side' ? 'keyboardWidth' : 'keyboardHeight');
    const currentSize = () => (this.dock === 'side' ? this.container.offsetWidth : this.container.offsetHeight);
    const resize = (size) => {
      const max = this.dock === 'side' ? window.innerWidth * 0.6 : window.innerHeight * 0.7;
      this.settings.set(sizeName(), Math.round(clamp(size, 220, max)));
    };

    resizer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      const start = { x: e.clientX, y: e.clientY, size: currentSize() };
      const move = (ev) => resize(start.size + (this.dock === 'side' ? start.x - ev.clientX : start.y - ev.clientY));
      const stop = () => {
        resizer.removeEventListener('pointermove', move);
        this.editor.revealPosition();
      };
      resizer.addEventListener('pointermove', move);
      resizer.addEventListener('lostpointercapture', stop, { once: true });
    });
    resizer.addEventListener('dblclick', () => this.settings.set(sizeName(), null));
    resizer.addEventListener('keydown', (e) => {
      const step = { ArrowUp: 16, ArrowLeft: 16, ArrowDown: -16, ArrowRight: -16 }[e.key];
      if (!step) return;
      e.preventDefault();
      resize(currentSize() + step);
    });
  }

  /** A floating keyboard is moved by its header */
  _bindFloating() {
    const header = this.container.querySelector('.keyboard-header');
    header.addEventListener('pointerdown', (e) => {
      if (this.dock !== 'float' || e.button !== 0 || e.target.closest('button')) return;
      header.setPointerCapture(e.pointerId);
      const box = this.container.getBoundingClientRect();
      const offset = { x: e.clientX - box.left, y: box.bottom - e.clientY };
      const move = (ev) => this._moveTo({
        left: ev.clientX - offset.x,
        bottom: window.innerHeight - ev.clientY - offset.y
      });
      const stop = () => {
        header.removeEventListener('pointermove', move);
        const { left, bottom } = this.container.getBoundingClientRect();
        this.settings.set('keyboardPosition', { left: Math.round(left), bottom: Math.round(window.innerHeight - bottom) });
      };
      header.addEventListener('pointermove', move);
      header.addEventListener('lostpointercapture', stop, { once: true });
    });
  }
}
