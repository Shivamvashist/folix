import { cleanText, clip } from '@folix/schema';
import mammoth from 'mammoth';
import { getDocumentProxy } from 'unpdf';

import { htmlToText } from './html-text';
import { isSafeToUnpack } from './inflate-check';
import { findLargestText, type PdfPiece, readPageLines } from './pdf-lines';

type PdfDocument = Awaited<ReturnType<typeof getDocumentProxy>>;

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

/** The most text that is read. Eight full pages are about a quarter of this. */
const MAX_TEXT_LENGTH = 100_000;

/** Below this many letters, the file is almost certainly a scanned image with no text layer. */
const MIN_LETTERS = 40;

/** The most addresses that are read from one file. */
const MAX_LINKS = 40;

type Contents = Pick<CvFile, 'text' | 'links' | 'largestText'>;

async function readPdf(document: PdfDocument): Promise<Contents> {
  const lines: string[] = [];
  const links = new Set<string>();
  let largestText = '';
  for (let number = 1; number <= document.numPages; number += 1) {
    const page = await document.getPage(number);
    const [content, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
    const pieces = content.items.flatMap((item): PdfPiece[] => {
      if (!('str' in item)) return [];
      const [, , , , x, y] = item.transform as number[];
      return [{ text: item.str, x: x ?? 0, y: y ?? 0, width: item.width, height: item.height }];
    });
    const [left = 0, , right = 0] = page.view;
    lines.push(...readPageLines(pieces, right - left));
    if (number === 1) largestText = findLargestText(pieces);
    for (const annotation of annotations as { url?: unknown }[]) {
      if (typeof annotation.url === 'string' && /^https?:/i.test(annotation.url)) links.add(annotation.url);
    }
  }
  return { text: lines.join('\n'), links: [...links], largestText };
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
      // The reader takes over the memory it is given, and the file is needed again.
      const document = await getDocumentProxy(bytes.slice());
      try {
        if (document.numPages > CV_MAX_PAGES) return { ok: false, reason: 'tooManyPages' };
        contents = await readPdf(document);
      } finally {
        await document.loadingTask.destroy();
      }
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
