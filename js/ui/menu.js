/**
 * The ⋮ menu. Every item (and toolbar button) with `data-action` runs that action.
 */

export class Menu {
  constructor(button, menu) {
    this.button = button;
    this.menu = menu;

    button.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));
    menu.addEventListener('click', (e) => {
      if (e.target.closest('[role^="menuitem"]')) this.close();
    });
    document.addEventListener('pointerdown', (e) => {
      if (this.isOpen && !menu.contains(e.target) && !button.contains(e.target)) this.close();
    });
    menu.addEventListener('keydown', (e) => this._handleKey(e));
  }

  get isOpen() {
    return !this.menu.hidden;
  }

  _items() {
    return [...this.menu.querySelectorAll('[role^="menuitem"]')].filter((item) => item.offsetParent !== null);
  }

  open() {
    this.menu.hidden = false;
    this.button.setAttribute('aria-expanded', 'true');
    this.menu.style.top = `${this.button.getBoundingClientRect().bottom + 6}px`;
    this._items()[0]?.focus();
  }

  close({ returnFocus = false } = {}) {
    this.menu.hidden = true;
    this.button.setAttribute('aria-expanded', 'false');
    if (returnFocus) this.button.focus();
  }

  _handleKey(e) {
    const items = this._items();
    const at = items.indexOf(document.activeElement);
    const target = {
      ArrowDown: items[(at + 1) % items.length],
      ArrowUp: items[(at - 1 + items.length) % items.length],
      Home: items[0],
      End: items.at(-1)
    }[e.key];
    if (target) {
      e.preventDefault();
      target.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.close({ returnFocus: true });
    } else if (e.key === 'Tab') {
      this.close();
    }
  }
}

/** @param {Record<string, () => void>} actions */
export function bindActions(actions) {
  document.addEventListener('click', (e) => {
    const name = e.target.closest('[data-action]')?.dataset.action;
    if (name) actions[name]();
  });
}
