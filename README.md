<div align="center">

<img src=".github/assets/logo.svg" alt="Vedalipi logo" width="130" />

# वेदलिपि · Vedalipi

**Write Sanskrit and Vedic text, with every svara in its place**

A free editor for Devanagari with Vedic accents. It runs in the browser, on phone and desktop, with no login.

[![Tests](https://github.com/aman0-007/vedalipi/actions/workflows/tests.yml/badge.svg)](https://github.com/aman0-007/vedalipi/actions/workflows/tests.yml)
[![JavaScript](https://img.shields.io/badge/JavaScript-no_framework-b86b27?logo=javascript&logoColor=white)](js)
[![Works offline](https://img.shields.io/badge/PWA-works_offline-3f6244?logo=pwa&logoColor=white)](manifest.webmanifest)
[![Unicode: Vedic Extensions](https://img.shields.io/badge/Unicode-Vedic_Extensions-756b5e)](js/data/vedic-svara.js)
[![License: MIT](https://img.shields.io/badge/license-MIT-5b667a)](LICENSE)

[**Open the editor**](https://aman0-007.github.io/vedalipi/)

</div>

![Vedalipi on a laptop and a phone](share.jpg)

- **Accents first:** the svara row is always one tap away, and rarer marks carry their official Unicode names.
- **Your text is not altered:** no hidden normalisation. Line endings and byte order marks survive opening and saving.
- **Two ways to type:** a Devanagari keyboard on screen, or phonetic typing on a Latin one.
- **Private:** what you write stays in your browser. Nothing is uploaded.

## See it in use

| Tap it | Or type it as it sounds |
|---|---|
| ![Typing an accented word on the virtual keyboard, then holding a key to choose a conjunct](.github/assets/keyboard.gif) | ![Typing Latin letters and choosing the Devanagari word](.github/assets/phonetic.gif) |
| Vowel keys give the mātrā after a consonant. Hold a key with a dot for conjuncts and rarer marks. | Type `namaste` and press Space. Where a spelling is ambiguous, both readings are offered. |

**Search that looks past svaras.** अग्नि also finds अ॒ग्नि.

![Finding an accented word by its plain spelling, with the keyboard docked at the side](.github/assets/find.png)

## What is in it

| Part | What it does |
|---|---|
| Keyboard | All letters on one page. Drag its edge to resize it; on large screens dock it at the bottom or side, or let it float |
| Phonetic typing | Suggests Devanagari as you type Latin letters, from a word list and spelling rules |
| Documents | Keeps everything you write in this browser and lists it, with sample Vedic passages |
| Files | Opens and saves UTF-8 `.txt`. A file that is not Unicode is refused rather than damaged |
| Find and replace | Matches with or without svaras, and undoes in one step |
| Unicode inspector | Shows the code points of the character before the cursor (on larger screens) |
| Print / PDF | Prints the whole text, accents included |
| Focus mode and settings | Text size, line spacing, page width, light or dark theme, keyboard position |

Documents live only in your browser, and clearing its data deletes them. Use **Save** for anything important.

## Phonetic spelling

Lowercase works for most words. Capitals choose the sounds plain letters cannot:

| Type | Get | Type | Get |
|---|---|---|---|
| `T` `Th` `D` `Dh` `N` | ट ठ ड ढ ण | `A` `I` `U`, or `aa` `ii` `uu` | आ ई ऊ |
| `Sh` | ष | `Ri` | ऋ |
| `M` | ं (anusvāra) | `H` | ः (visarga) |
| `L` | ळ | | |

## Shortcuts

On a Mac, use ⌘ for Ctrl and ⌥ for Alt.

| Keys | What they do |
|---|---|
| `Alt+1` to `Alt+0` | Type the marks of the svara row |
| `Ctrl+M` | Phonetic typing on or off |
| `Space`, `Enter`, `Tab` or `1`–`5` | Accept a phonetic suggestion. `Esc` keeps the Latin word |
| `Ctrl+S`, `Ctrl+O`, `Alt+N` | Save, open, new document |
| `Ctrl+F` | Find and replace |
| `Ctrl+Z`, `Ctrl+Y` | Undo, redo |
| `F9` | Focus mode |

## Install it

Open the [editor](https://aman0-007.github.io/vedalipi/) and choose **Install app** in the browser menu, or
**Share > Add to Home Screen** on an iPhone. After the first visit it also works offline.

## Run it

There is nothing to build. Serve the folder with any static server:

```bash
python3 -m http.server 8000    # http://localhost:8000
```

The tests need Node.js 22:

```bash
npm install
npx playwright install chromium    # first time only
npm test
```

| Command | What it does |
|---|---|
| `npm test` | Runs everything, including the browser tests at phone and desktop size |
| `npm run test:unit` | Checks only the typing rules, search, storage and Unicode data. No browser needed |

## Where things are

```
index.html               The page, its menu and its dialogs
css/                     Styles. base.css holds every colour, for the light and dark themes
js/app.js                Starts the app and connects its parts
js/data/                 Letters, signs and Vedic marks with their Unicode names, and the sample texts
js/editor/               The text area, line numbers, undo, and search
js/files/                Opening, saving, and the documents kept in the browser
js/keyboard/             The virtual keyboard. layout.js decides what is on it
js/transliteration/      Phonetic typing: the rules, the word list and the suggestions
js/ui/                   Toolbar, menu, find bar, settings, documents, printing
service-worker.js        Makes the app work offline
fonts/                   Noto Serif Devanagari, Inter and JetBrains Mono, with their licences
tests/                   Unit tests, and browser tests in tests/browser/
```

## Common changes

- **Add a word to phonetic typing:** add it to `SANSKRIT_DICT` in `js/transliteration/phonetic-engine.js`.
- **Move a key or change what holding it offers:** edit `MAIN_ROWS`, `SVARA_BAR` or `VARIANTS` in `js/keyboard/layout.js`.
- **Add a Vedic mark or a sample text:** add it to `js/data/vedic-svara.js`.
- **Add a script, style, font or icon:** also list it in `service-worker.js`, or it will be missing offline. A test checks this.
- **Change colours:** `css/base.css`.

## Problems and corrections

Please [open an issue](https://github.com/aman0-007/vedalipi/issues/new/choose). Corrections to accents, mark names and
sample texts are especially welcome; please name the edition you compared with.

## Contributing

Everyone is welcome to improve Vedalipi:

1. Fork the repository and create a branch.
2. Make your change. **Common changes** above says where things go.
3. Run `npm test`, and add a test if you fixed a bug or added a feature.
4. Open a pull request that says what changed and why. The tests run on it automatically.

For a large change, please open an issue first so it can be discussed.

## Licence

[MIT](LICENSE) © 2026 aman0-007. You can use, change and share the code, as long as you keep the copyright notice.
The fonts in `fonts/` are under the SIL Open Font License, included beside them.
