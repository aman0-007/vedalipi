/**
 * Decoding and encoding of text files. A textarea only holds "\n" line endings and
 * no byte order mark, so both are remembered and put back when saving.
 */

const BOM = '\uFEFF';

export const DEFAULT_FORMAT = Object.freeze({ eol: '\n', bom: false });

/** Most frequent line ending of a text; only a file that mixes them is unified */
function detectEol(text) {
  const crlf = (text.match(/\r\n/g) || []).length;
  const lf = (text.match(/\n/g) || []).length - crlf;
  const cr = (text.match(/\r/g) || []).length - crlf;
  if (crlf > 0 && crlf >= lf && crlf >= cr) return '\r\n';
  return cr > lf ? '\r' : '\n';
}

/**
 * @param {ArrayBuffer} buffer
 * @returns {{ text: string, format: { eol: string, bom: boolean } }}
 * @throws {TypeError} when the bytes are not valid UTF-8 (or UTF-16 with a byte order mark)
 */
export function decodeText(buffer) {
  const [b0, b1] = new Uint8Array(buffer);
  let encoding = 'utf-8';
  if (b0 === 0xFF && b1 === 0xFE) encoding = 'utf-16le';
  if (b0 === 0xFE && b1 === 0xFF) encoding = 'utf-16be';

  const raw = new TextDecoder(encoding, { fatal: true, ignoreBOM: true }).decode(buffer);
  const hasBom = raw.startsWith(BOM);
  const body = hasBom ? raw.slice(1) : raw;
  return {
    text: body.replace(/\r\n?/g, '\n'),
    // UTF-16 files are saved as UTF-8, where the mark is not needed
    format: { eol: detectEol(body), bom: hasBom && encoding === 'utf-8' }
  };
}

/** Text as it is written to the file */
export function encodeText(text, { eol, bom } = DEFAULT_FORMAT) {
  return (bom ? BOM : '') + (eol === '\n' ? text : text.replace(/\n/g, eol));
}

/** Clean up a typed file name and make sure it ends in .txt */
export function normalizeFileName(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return 'untitled.txt';
  return /\.txt$/i.test(trimmed) ? trimmed : `${trimmed}.txt`;
}
