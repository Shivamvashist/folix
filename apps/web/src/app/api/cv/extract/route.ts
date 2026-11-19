import { CV_MAX_BYTES, CV_MAX_PAGES, extractFromCvText, readCvFile } from '@folix/ai';

import { getCurrentUser } from '@/server/auth/session';

const NO_STORE = { 'Cache-Control': 'no-store' };

const READ_ERRORS = {
  tooLarge: {
    status: 413,
    message: `That file is over ${CV_MAX_BYTES / 1024 / 1024} MB. Try a smaller export.`,
  },
  unsupported: { status: 415, message: 'Upload a PDF or a Word (.docx) file.' },
  tooManyPages: {
    status: 422,
    message: `That file has more than ${CV_MAX_PAGES} pages. Upload your CV only.`,
  },
  noText: {
    status: 422,
    message: 'We could not find any text. If your CV is a scanned image, export it again as a PDF with text.',
  },
  unreadable: {
    status: 422,
    message: 'We could not open that file. It may be damaged or password protected.',
  },
} as const;

function errorResponse(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status, headers: NO_STORE });
}

/**
 * Reads a CV and returns what it found. The file is read in memory and never stored, so
 * nothing is kept after the response (docs/rules/06-security-privacy.md, "Uploads").
 */
export async function POST(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return errorResponse(401, 'unauthenticated', 'Sign in to upload a CV.');

  // Refuse oversized bodies before reading them, when the browser says how big they are.
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > CV_MAX_BYTES + 64 * 1024) {
    return errorResponse(413, 'tooLarge', READ_ERRORS.tooLarge.message);
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get('file');
  } catch {
    return errorResponse(400, 'validation', 'Choose a file to upload.');
  }
  if (!(file instanceof File) || file.size === 0) {
    return errorResponse(400, 'validation', 'Choose a file to upload.');
  }
  if (file.size > CV_MAX_BYTES) return errorResponse(413, 'tooLarge', READ_ERRORS.tooLarge.message);

  const result = await readCvFile(new Uint8Array(await file.arrayBuffer()));
  if (!result.ok) {
    const { status, message } = READ_ERRORS[result.reason];
    return errorResponse(status, result.reason, message);
  }

  const extraction = extractFromCvText(result.text, user.email);
  return Response.json(extraction, { headers: NO_STORE });
}
