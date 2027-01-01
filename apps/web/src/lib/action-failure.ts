import type { ActionErrorCode } from '@/lib/action-result';

/** A failure the person can act on: its message comes from the server and is safe to show. */
export class ActionFailure extends Error {
  constructor(
    message: string,
    /** What kind it is, for a screen that does more than show the message. */
    readonly code?: ActionErrorCode,
  ) {
    super(message);
  }
}

export const isPremiumFailure = (error: unknown): boolean =>
  error instanceof ActionFailure && error.code === 'premiumNeeded';

/** For TanStack Query's `retry`: a failure the person can act on is not worth retrying. */
export function retryUnlessActionFailure(failureCount: number, error: Error): boolean {
  return !(error instanceof ActionFailure) && failureCount < 1;
}

export function toFailureMessage(error: Error | null): string | null {
  if (!error) return null;
  return error instanceof ActionFailure
    ? error.message
    : 'Something went wrong. Check your connection and try again.';
}
