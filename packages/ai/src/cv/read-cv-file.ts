import { cleanText, clip } from '@folix/schema';
import mammoth from 'mammoth';

import { htmlToText } from './html-text';
import { isSafeToUnpack } from './inflate-check';
import { isSafePdf } from './pdf-check';
import { findLargestText, readPageLines } from './pdf-lines';
import { type PdfPage, readPdf } from './read-pdf';

/**
 * Reads the text out of an uploaded CV. The file type is decided from its first bytes, not
 * its name or the browser's claim, so a renamed file cannot pass as a CV.
 */

export const CV_MAX_BYTES = 4 * 1024 * 1024;
export const CV_MAX_PAGES = 8;

export type CvFileKind = 'pdf' | 'docx';

/** What a CV holds, before anyone has made sense of it. */
export type CvFile = {
  kind: CvFileKind;
  bytes: Uint8Array;
  /** The text in reading order, one line per line on the page. */
  text: string;
  /** False for a scan: there is next to no text, only a picture of it. */
  hasText: boolean;
  /** The addresses behind words such as "GitHub". */
  links: string[];
  /** What stands out at the top of the first page, which is mostly the name. */
  largestText: string;
};

export type CvReadFailure = 'tooLarge' | 'unsupported' | 'tooManyPages' | 'unreadable';

export type CvReadResult = { ok: true; file: CvFile } | { ok: false; reason: CvReadFailure };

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
/** The same for a PDF, whose fonts are counted too. */
const MAX_UNPACKED_PDF_BYTES = 100 * 1024 * 1024;

/** The most text that is read. Eight full pages are about a quarter of this. */
const MAX_TEXT_LENGTH = 100_000;

/** Below this many letters, the file is almost certainly a scanned image with no text layer. */
const MIN_LETTERS = 40;

/** The most addresses that are read from one file. */
const MAX_LINKS = 40;

type Contents = Pick<CvFile, 'text' | 'links' | 'largestText'>;

function toContents(pages: PdfPage[]): Contents {
  return {
    text: pages.flatMap(({ pieces, width }) => readPageLines(pieces, width)).join('\n'),
    links: [...new Set(pages.flatMap((page) => page.links).filter((url) => /^https?:/i.test(url)))],
    largestText: findLargestText(pages[0]?.pieces ?? []),
  };
}

async function readDocx(bytes: Uint8Array): Promise<Contents> {
  const noPicture = mammoth.images.imgElement(() => Promise.resolve({ src: '' }));
  const { value } = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }, { convertImage: noPicture });
  return { ...htmlToText(value), largestText: '' };
}

export async function readCvFile(bytes: Uint8Array): Promise<CvReadResult> {
  if (bytes.byteLength > CV_MAX_BYTES) return { ok: false, reason: 'tooLarge' };
  const kind = detectCvFileKind(bytes);
  if (!kind) return { ok: false, reason: 'unsupported' };

  try {
    let contents: Contents;
    if (kind === 'pdf') {
      if (!(await isSafePdf(bytes, MAX_UNPACKED_PDF_BYTES))) return { ok: false, reason: 'unreadable' };
      const answer = await readPdf(bytes, CV_MAX_PAGES);
      if (answer.kind === 'tooManyPages') return { ok: false, reason: 'tooManyPages' };
      contents = toContents(answer.pages);
    } else {
      if (!isSafeToUnpack(bytes, MAX_UNPACKED_BYTES)) return { ok: false, reason: 'unreadable' };
      contents = await readDocx(bytes);
    }

    const text = cleanText(clip(contents.text, MAX_TEXT_LENGTH));
    const letters = text.replace(/[^\p{L}]/gu, '').length;
    return {
      ok: true,
      file: {
        kind,
        bytes,
        text,
        hasText: letters >= MIN_LETTERS,
        links: contents.links.slice(0, MAX_LINKS),
        largestText: cleanText(clip(contents.largestText, 200)),
      },
    };
  } catch {
    // A damaged, encrypted or mislabelled file. A ZIP that is not a Word file lands here too.
    return { ok: false, reason: 'unreadable' };
  }
}
