/**
 * Printing (and saving as PDF). A textarea prints only its visible part, so the
 * whole text is laid out separately; see css/print.css.
 */
export function bindPrinting(editor, fileManager, printArea) {
  const { title } = document;
  window.addEventListener('beforeprint', () => {
    printArea.textContent = editor.getText();
    printArea.style.lineHeight = editor.lineHeightRatio;
    // Browsers suggest the title as the PDF's file name
    document.title = fileManager.currentFileName.replace(/\.txt$/i, '');
  });
  window.addEventListener('afterprint', () => {
    printArea.textContent = '';
    document.title = title;
  });
}
