import 'server-only';

export type AdminErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'methodNotAllowed'
  | 'validation'
  | 'conflict'
  | 'rateLimited'
  | 'serverError';

const STATUS: Record<AdminErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  methodNotAllowed: 405,
  validation: 400,
  conflict: 409,
  rateLimited: 429,
  serverError: 500,
};

/** Thrown by anything behind the admin door. The message is written for the panel to show. */
export class AdminError extends Error {
  readonly status: number;

  constructor(
    readonly code: AdminErrorCode,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
    this.status = STATUS[code];
  }
}
