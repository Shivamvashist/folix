import 'server-only';

import { randomUUID } from 'node:crypto';

import { type AdminActor, consumeNonce } from '@folix/db';
import { ADMIN_API_PATH, ADMIN_CLOCK_SKEW_SECONDS } from '@folix/schema/admin-signature';
import type { z } from 'zod';

import { env } from '@/env';
import { type AdminScope, parseAdminKeys } from '@/lib/admin-keys';
import { AdminError } from '@/server/admin/admin-error';
import { verifyAdminRequest } from '@/server/admin/verify-request';
import { db } from '@/server/db';
import { checkRateLimit, getRetryHeaders } from '@/server/rate-limit/rate-limit';

export type AdminContext = {
  params: Record<string, string>;
  scope: AdminScope;
  /** Who asked, for the log. A change adds its note. */
  by: Omit<AdminActor, 'note'>;
  now: Date;
};

type Input = Record<string, unknown>;
/** One thing the panel can ask for. GET reads; everything else changes something. */
export type AdminEndpoint = {
  method: 'GET' | 'PUT' | 'POST';
  /** Below the path of the API, with `:name` for a part that varies. */
  path: string;
  /** Checks the query of a GET, or the body of a change. */
  input: z.ZodType;
  /** What the answer looks like. Whatever it does not name is dropped. */
  output: z.ZodType;
  run: (input: never, context: AdminContext) => Promise<unknown>;
};

/** Ties the types of an endpoint together, so a handler gets its checked input. */
export function defineEndpoint<In extends z.ZodType, Out extends z.ZodType>(endpoint: {
  method: AdminEndpoint['method'];
  path: string;
  input: In;
  output: Out;
  run: (input: z.output<In>, context: AdminContext) => Promise<z.input<Out>>;
}): AdminEndpoint {
  return endpoint;
}

/** A copy of a request is refused for longer than its time stays valid on any clock. */
const NONCE_SECONDS = ADMIN_CLOCK_SKEW_SECONDS * 5;
const PARAM = /^[A-Za-z0-9_-]{1,64}$/;

function answer(status: number, body: unknown, requestId: string, headers: Record<string, string> = {}) {
  return Response.json(body, {
    status,
    headers: {
      ...headers,
      'Cache-Control': 'no-store',
      'X-Request-Id': requestId,
      'X-Robots-Tag': 'noindex',
    },
  });
}

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const [wanted, given] = [pattern.split('/'), path.split('/')];
  if (wanted.length !== given.length) return null;
  const params: Record<string, string> = {};
  for (const [index, part] of wanted.entries()) {
    const value = given[index] ?? '';
    if (!part.startsWith(':')) {
      if (part !== value) return null;
    } else if (PARAM.test(value)) {
      params[part.slice(1)] = value;
    } else return null;
  }
  return params;
}

function findEndpoint(endpoints: readonly AdminEndpoint[], method: string, path: string) {
  const matches = endpoints.flatMap((endpoint) => {
    const params = matchPath(endpoint.path, path);
    return params ? [{ endpoint, params }] : [];
  });
  if (matches.length === 0) throw new AdminError('notFound', 'There is nothing at that path.');
  const match = matches.find(({ endpoint }) => endpoint.method === method);
  if (match) return match;
  const allow = matches.map(({ endpoint }) => endpoint.method).join(', ');
  throw new AdminError('methodNotAllowed', `Use ${allow} here.`, { Allow: allow });
}

function readInput(method: string, url: URL, body: string): unknown {
  if (method === 'GET') return Object.fromEntries(url.searchParams);
  try {
    return JSON.parse(body) as Input;
  } catch {
    throw new AdminError('validation', 'The body is not JSON.');
  }
}

async function open(request: Request, endpoints: readonly AdminEndpoint[], requestId: string) {
  // No keys, no API: nothing here answers, or says that it exists.
  const keys = env.ADMIN_API_KEYS === undefined ? null : parseAdminKeys(env.ADMIN_API_KEYS);
  if (!keys?.length) throw new AdminError('notFound', 'Not found.');

  const now = new Date();
  const origin = new URL(env.NEXT_PUBLIC_APP_URL).origin;
  const verified = await verifyAdminRequest(request, { keys, origin, now });
  // One answer for every reason: telling them apart would help somebody who is trying.
  const refuse = (reason: string) => {
    console.warn('[admin] request refused', { requestId, reason });
    return new AdminError('unauthorized', 'This request is not signed by a key we know.');
  };
  if ('refusal' in verified) throw refuse(verified.refusal);
  const { key, actor, nonce, body } = verified;
  if (!(await consumeNonce(db, nonce, NONCE_SECONDS))) throw refuse('used before');

  const url = new URL(request.url);
  const path = url.pathname.slice(ADMIN_API_PATH.length).replace(/^\//, '');
  const { endpoint, params } = findEndpoint(endpoints, request.method, path);
  const isChange = endpoint.method !== 'GET';
  if (isChange && key.scope !== 'full') {
    throw new AdminError('forbidden', 'This key can only read.');
  }
  const limit = await checkRateLimit(isChange ? 'adminWrite' : 'adminRead', key.id);
  if (!limit.isAllowed) {
    throw new AdminError('rateLimited', 'Too many requests. Wait a moment.', getRetryHeaders(limit));
  }

  const input = endpoint.input.safeParse(readInput(request.method, url, body));
  if (!input.success) {
    const [issue] = input.error.issues;
    const field = issue?.path.join('.');
    throw new AdminError('validation', field ? `${field}: ${issue?.message}` : 'That is not valid.');
  }
  const by = { via: key.id, actor, requestId };
  const result = await endpoint.run(input.data as never, { params, scope: key.scope, by, now });
  if (isChange) console.warn('[admin] change', { ...by, method: endpoint.method, path });
  return endpoint.output.parse(result);
}

/**
 * The only way into the admin API. Every method on every path comes through here, so no endpoint can
 * forget a check: who signed, whether it is a copy, what the key may do, how often, and what goes out.
 */
export async function handleAdminRequest(
  request: Request,
  endpoints: readonly AdminEndpoint[],
): Promise<Response> {
  const requestId = randomUUID();
  try {
    return answer(200, await open(request, endpoints, requestId), requestId);
  } catch (error) {
    if (error instanceof AdminError) {
      const body = { error: { code: error.code, message: error.message }, requestId };
      return answer(error.status, body, requestId, error.headers);
    }
    // What went wrong stays with us. The id finds it in the log.
    console.error('[admin] request failed', { requestId, error });
    const body = { error: { code: 'serverError', message: 'Something went wrong on our side.' }, requestId };
    return answer(500, body, requestId);
  }
}
