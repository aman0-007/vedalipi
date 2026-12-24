/**
 * Settings dialog: every control with `data-setting` edits that preference.
 */

const KEYBOARD_SIZES = { compact: 296, large: 430 };

export class SettingsPanel {
  /**
   * @param {HTMLDialogElement} dialog
   * @param {import('../settings.js').Settings} settings
   * @param {import('../editor/editor.js').SanskritEditor} editor
   */
  constructor(dialog, settings, editor) {
    this.dialog = dialog;
    this.settings = settings;
    this.editor = editor;
    this.sizeSelect = dialog.querySelector('#keyboardSize');

    dialog.addEventListener('input', (e) => {
      const { setting } = e.target.dataset;
      if (!setting) return;
      const { type, checked, value } = e.target;
      settings.set(setting, type === 'checkbox' ? checked : type === 'range' ? Number(value) : value);
    });
    this.sizeSelect.addEventListener('change', () => {
      settings.set('keyboardHeight', KEYBOARD_SIZES[this.sizeSelect.value] ?? null);
    });
    dialog.querySelector('#resetSettings').addEventListener('click', () => settings.reset());
    settings.onChange(() => this._sync());
  }

  open() {
    this._sync();
    this.dialog.showModal();
  }

  _sync() {
    this.dialog.querySelectorAll('[data-setting]').forEach((control) => {
      const name = control.dataset.setting;
      const value = name === 'fontSize' ? this.editor.fontSize : this.settings.get(name);
      if (control.type === 'checkbox') control.checked = value;
      else control.value = value;
      const output = this.dialog.querySelector(`output[for="${control.id}"]`);
      if (output) output.textContent = name === 'fontSize' ? `${value}px` : value;
    });

    const height = this.settings.get('keyboardHeight');
    const preset = Object.keys(KEYBOARD_SIZES).find((name) => KEYBOARD_SIZES[name] === height);
    this.sizeSelect.value = height === null ? 'normal' : preset ?? 'custom';
  }
}
