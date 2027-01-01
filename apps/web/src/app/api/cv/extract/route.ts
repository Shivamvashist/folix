import { CV_MAX_BYTES, CV_MAX_PAGES, readCv } from '@folix/ai';

import { getCurrentUser } from '@/server/auth/session';
import { isFromOwnPage } from '@/server/http/request-guard';
import { getCvModel } from '@/server/intake/cv-model';
import { checkRateLimit, getRetryHeaders } from '@/server/rate-limit/rate-limit';

/** A model may think about a long CV for 50 seconds (`extract-with-model.ts`). */
export const maxDuration = 60;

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

function errorResponse(status: number, code: string, message: string, headers = NO_STORE): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

/**
 * Reads a CV and returns what it found. The file is read in memory and never stored, so
 * nothing is kept after the response (docs/rules/06-security-privacy.md, "Uploads"). With a
 * GEMINI_API_KEY it goes to Google Gemini to be read. Without one it never leaves this server.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request)) return errorResponse(403, 'forbidden', 'Upload your CV on our own page.');
  const user = await getCurrentUser();
  if (!user) return errorResponse(401, 'unauthenticated', 'Sign in to upload a CV.');

  // Refuse oversized bodies before reading them, when the browser says how big they are.
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > CV_MAX_BYTES + 64 * 1024) {
    return errorResponse(413, 'tooLarge', READ_ERRORS.tooLarge.message);
  }

  const limit = await checkRateLimit('cvUpload', user.id);
  if (!limit.isAllowed) {
    const message = 'You have uploaded a lot of files. Try again in an hour.';
    return errorResponse(429, 'rateLimited', message, getRetryHeaders(limit));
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

  const result = await readCv(new Uint8Array(await file.arrayBuffer()), {
    accountEmail: user.email,
    model: await getCvModel(user.id),
  });
  if (!result.ok) {
    const { status, message } = READ_ERRORS[result.reason];
    return errorResponse(status, result.reason, message);
  }

  return Response.json(result.extraction, { headers: NO_STORE });
}
