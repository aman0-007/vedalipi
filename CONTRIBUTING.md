# Contributing to Vedalipi

Thank you for helping. Fixes, new words, corrections to accents and new features are all welcome.

## Report a problem

[Open an issue](https://github.com/aman0-007/vedalipi/issues/new/choose) with the text or character it happens with,
and your device and browser. For a wrong accent, mark name or sample text, please name the edition you compared with.

For a large change, open an issue before you start so it can be discussed.

## Make a change

1. Fork the repository and create a branch.
2. Run the app. There is nothing to build:

   ```bash
   python3 -m http.server 8000    # http://localhost:8000
   ```

3. Make your change. The README says [where things are](README.md#where-things-are) and how to make
   [common changes](README.md#common-changes).
4. Run the tests. They need Node.js 22:

   ```bash
   npm install
   npx playwright install chromium    # first time only
   npm test
   ```

5. Open a pull request that says what changed and why.

## Please keep in mind

- **Never alter the user's text.** Do not normalise Unicode or change line endings when opening or saving.
- **Plain HTML, CSS and JavaScript.** No framework, no build step, and nothing loaded from other sites.
- **Phone and desktop.** Try your change at both sizes, and in the light and dark themes.
- **Offline.** List any new script, style, font or icon in `service-worker.js`. A test checks this.
- **Tests.** Add one when you fix a bug or add a feature.
- **One subject per pull request.** Small ones are easier to review.

Your contribution will be under the project's [MIT licence](LICENSE).
