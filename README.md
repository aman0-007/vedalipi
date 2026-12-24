# वेदलिपि (Vedalipi) — Sanskrit & Vedic Text Editor

A web-based text editor for Sanskrit and Vedic literature, crafted with a **modern scholarly + traditional manuscript** visual aesthetic. Built with vanilla HTML, CSS, and JavaScript.

---

## ✨ Features

- **Vedic Svara & Combining Marks**: Full Unicode support for Vedic accents (`उदात्त / स्वरित`, `अनुदात्त`, `दीर्घ स्वरित`, `द्वि-स्वरित`, `जिह्वामूलीय`, `उपध्मानीय`, and more) without automatic or lossy normalization.
- **Phonetic Transliteration (`Ctrl+M`)**: Type phonetically in Roman letters (e.g., `namaste`, `agnim`, `shri`) with an interactive Devanagari suggestion menu.
- **Virtual Vedic Keyboard**: On-screen palette organized by Vedic marks, mātrās, vowels, consonants, and numerals, plus a quick-access Vedic svara bar.
- **Synchronized Line Gutter**: Custom line numbering with baseline offset alignment matching Devanagari manuscript proportions.
- **Real-Time Unicode Inspector**: Live status bar displaying the code points of the character before the cursor (`U+09xx`, `U+1CDx`; hidden on small screens), word count, line count, and byte size.
- **File Management**: Open local `.txt` files, drag-and-drop text files into the editor, rename documents, and export exact UTF-8 files. Line endings and a byte order mark are kept; files that are not Unicode text are refused rather than damaged.
- **Sample Texts**: Open accented Vedic passages from the **Samples** menu.
- **Works Offline**: Installable, with all fonts bundled (SIL Open Font License, see `fonts/`).
- **Manuscript Themes**: Warm Ivory light mode and Charcoal/Near-Black dark mode with muted saffron accents.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + M` / `⌘ + M` | Toggle Phonetic Sanskrit Transliteration |
| `Ctrl + S` / `⌘ + S` | Save file as UTF-8 `.txt` |
| `Ctrl + O` / `⌘ + O` | Open local text file |
| `Alt + N` / `⌥ + N` | Create new document |
| `Ctrl + Z` / `⌘ + Z` | Undo |
| `Ctrl + Y` / `⌘ + Y` | Redo |
| `1`–`9` *(in phonetic popup)* | Select transliteration candidate |
| `Space` / `Enter` *(in popup)* | Select active candidate |
| `Escape` | Dismiss suggestion popup |

---

## 🚀 Getting Started

1. Open the editor in your browser.
2. Type directly in Devanagari using your system keyboard, or toggle **Phonetic** (`Ctrl+M`) to type using phonetic Roman input.
3. Use the **Virtual Keyboard** at the bottom to insert specialized Vedic accents and rare combining marks.
4. On a phone or tablet, hide the virtual keyboard to use your system keyboard (including phonetic typing).
5. Save your work anytime with **Save UTF-8** (`Ctrl+S`). Drafts are also kept automatically in this browser.

### Phonetic spelling

Lowercase typing works for most words. Capitals select sounds plain English letters cannot:

| Type | Get | Type | Get |
| :--- | :--- | :--- | :--- |
| `T` `Th` `D` `Dh` `N` | ट ठ ड ढ ण | `A` `I` `U` (or `aa` `ii` `uu`) | आ ई ऊ |
| `Sh` | ष | `Ri` | ऋ / ृ |
| `M` | ं | `H` | ः |
| `L` | ळ | | |

Where `ri` is ambiguous (`kriya` / `kripa`), both spellings are suggested.

---

## 🧪 Tests

```sh
npm install
npx playwright install chromium   # first time only
npm test
```
