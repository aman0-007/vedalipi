# वेदलिपि (Vedalipi) — Sanskrit & Vedic Text Editor

A web-based text editor for Sanskrit and Vedic literature, crafted with a **modern scholarly + traditional manuscript** visual aesthetic. Built with vanilla HTML, CSS, and JavaScript.

---

## ✨ Features

- **Vedic Svara & Combining Marks**: Full Unicode support for Vedic accents (`उदात्त / स्वरित`, `अनुदात्त`, `दीर्घ स्वरित`, `द्वि-स्वरित`, `जिह्वामूलीय`, `उपध्मानीय`, and more) without automatic or lossy normalization.
- **Phonetic Transliteration (`Ctrl+M`)**: Type phonetically in Roman letters (e.g., `namaste`, `agnim`, `shri`) with an interactive Devanagari suggestion menu.
- **Virtual Vedic Keyboard**: All letters on one page with the svara row always on top. Vowel keys give the mātrā after a consonant; hold a key for conjuncts and rarer marks. Resize it by its edge, and on large screens dock it at the bottom or side, or let it float.
- **Find & Replace**: Can ignore svaras, so `अग्नि` also finds `अ॒ग्नि`.
- **Documents**: Everything you write is kept in this browser automatically and listed under **Documents**.
- **Print / PDF**, **Focus Mode** and **Settings** (text size, line spacing, page width, theme, keyboard) in the ⋮ menu.
- **Synchronized Line Gutter**: Custom line numbering with baseline offset alignment matching Devanagari manuscript proportions.
- **Real-Time Unicode Inspector**: Live status bar displaying the code points of the character before the cursor (`U+09xx`, `U+1CDx`; hidden on small screens), word count, line count, and byte size.
- **File Management**: Open local `.txt` files, drag-and-drop text files into the editor, rename documents, and export exact UTF-8 files. Line endings and a byte order mark are kept; files that are not Unicode text are refused rather than damaged.
- **Sample Texts**: Open accented Vedic passages from **Documents**.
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
| `Ctrl + F` / `⌘ + F` | Find & replace |
| `Alt + 1` … `Alt + 0` | Type the marks of the svara row |
| `F9` | Focus mode |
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
5. Save your work anytime with **Save** (`Ctrl+S`). Until then your text is kept in this browser only.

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
