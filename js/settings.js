/**
 * User preferences, remembered in this browser.
 */

import { readJson, writeJson } from './storage.js';

const SETTINGS_KEY = 'vedalipi_settings';

export const DEFAULT_SETTINGS = Object.freeze({
  theme: 'system', // 'system' | 'light' | 'dark'
  fontSize: null, // px; null = default for the screen size
  lineSpacing: 1.9,
  lineNumbers: true,
  pageWidth: 'page', // 'page' | 'full'
  keyboardDock: 'bottom', // 'bottom' | 'side' | 'float'; large screens only
  keyboardHeight: null, // px; null = default for the screen size
  keyboardWidth: null, // px, when docked at the side
  keyboardPosition: null, // { left, bottom } in px, when floating
  smartVowels: true,
  keyFeedback: true
});

export class Settings {
  constructor() {
    this.values = { ...DEFAULT_SETTINGS, ...this._readOldTheme(), ...readJson(SETTINGS_KEY, {}) };
    this.listeners = new Set();
  }

  /** The theme used to be stored on its own, as plain text */
  _readOldTheme() {
    try {
      const theme = localStorage.getItem('sanskrit_editor_theme');
      return theme === 'dark' || theme === 'light' ? { theme } : {};
    } catch {
      return {};
    }
  }

  get(name) {
    return this.values[name];
  }

  set(name, value) {
    if (this.values[name] === value) return;
    this.values = { ...this.values, [name]: value };
    this._changed();
  }

  reset() {
    this.values = { ...DEFAULT_SETTINGS };
    this._changed();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _changed() {
    writeJson(SETTINGS_KEY, this.values);
    this.listeners.forEach((fn) => fn(this));
  }
}
