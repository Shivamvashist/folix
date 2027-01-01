import { toNextJsHandler } from 'better-auth/next-js';

import { auth } from '@/server/auth/auth';

/**
 * What the sign-in pages use, and nothing more. The library has some thirty other addresses, for
 * passwords, tokens and profiles, that we do not offer. What the app needs of those it calls on the
 * server, after its own checks.
 */
const ALLOWED =
  /^\/api\/auth\/(?:get-session|sign-out|error|sign-in\/(?:social|magic-link)|magic-link\/verify|callback\/(?:google|github))$/;

/** An email address, a name and a path to return to. */
const MAX_BODY_BYTES = 8 * 1024;

const handlers = toNextJsHandler(auth);

function guard(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const isTooLong = Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES;
    if (isTooLong || !ALLOWED.test(new URL(request.url).pathname)) {
      return Response.json({ code: 'NOT_FOUND' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    return handler(request);
  };
}

export const GET = guard(handlers.GET);
export const POST = guard(handlers.POST);
