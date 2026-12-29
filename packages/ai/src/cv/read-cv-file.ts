import { cleanText, clip } from '@folix/schema';
import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';

import { isSafeToUnpack } from './inflate-check';

/**
 * Reads the text out of an uploaded CV. The file type is decided from its first bytes, not
 * its name or the browser's claim, so a renamed file cannot pass as a CV.
 */

export const CV_MAX_BYTES = 4 * 1024 * 1024;
export const CV_MAX_PAGES = 8;

export type CvFileKind = 'pdf' | 'docx';

export type CvReadResult =
  | { ok: true; kind: CvFileKind; text: string }
  | { ok: false; reason: 'tooLarge' | 'unsupported' | 'tooManyPages' | 'noText' | 'unreadable' };

/** `%PDF` */
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46];
/** `PK\x03\x04`: a ZIP container, which DOCX is. */
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04];

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

export function detectCvFileKind(bytes: Uint8Array): CvFileKind | null {
  if (startsWith(bytes, PDF_SIGNATURE)) return 'pdf';
  if (startsWith(bytes, ZIP_SIGNATURE)) return 'docx';
  return null;
}

/** The most a Word file may unpack to. A CV is well under a tenth of this. */
const MAX_UNPACKED_BYTES = 5 * 1024 * 1024;

/** The most text that is read. Eight full pages are about a quarter of this. */
const MAX_TEXT_LENGTH = 100_000;

/** Below this many letters, the file is almost certainly a scanned image with no text layer. */
const MIN_LETTERS = 40;

export async function readCvFile(bytes: Uint8Array): Promise<CvReadResult> {
  if (bytes.byteLength > CV_MAX_BYTES) return { ok: false, reason: 'tooLarge' };
  const kind = detectCvFileKind(bytes);
  if (!kind) return { ok: false, reason: 'unsupported' };

  try {
    let text: string;
    if (kind === 'pdf') {
      const document = await getDocumentProxy(bytes);
      try {
        if (document.numPages > CV_MAX_PAGES) return { ok: false, reason: 'tooManyPages' };
        const result = await extractText(document, { mergePages: false });
        text = result.text.join('\n');
      } finally {
        await document.loadingTask.destroy();
      }
    } else {
      if (!isSafeToUnpack(bytes, MAX_UNPACKED_BYTES)) return { ok: false, reason: 'unreadable' };
      const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      text = result.value;
    }

    text = cleanText(clip(text, MAX_TEXT_LENGTH));
    const letters = text.replace(/[^\p{L}]/gu, '').length;
    if (letters < MIN_LETTERS) return { ok: false, reason: 'noText' };
    return { ok: true, kind, text };
  } catch {
    // A damaged, encrypted or mislabelled file. A ZIP that is not a Word file lands here too.
    return { ok: false, reason: 'unreadable' };
  }
}
