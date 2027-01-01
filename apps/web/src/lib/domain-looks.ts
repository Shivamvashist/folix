import { isFinalFailure } from '@/lib/action-failure';
import type { DomainState } from '@/lib/domain-state';

const LOOK_SOON_MS = 30_000;
const LOOK_LATER_MS = 120_000;
/** How long somebody sits and waits for it. */
const SOON_FOR_MS = 6 * 60_000;

type LastLook = {
  data: DomainState | undefined;
  error: Error | null;
  /** In milliseconds, 0 when there was none. */
  dataUpdatedAt: number;
  errorUpdatedAt: number;
};

/**
 * In how many milliseconds a domain is looked at again: soon in the first minutes that somebody waits for it, and
 * less often after that or while nobody does (`waitingSince` is 0). Null when it is ready, or when looking again
 * would change nothing.
 */
export function getNextLook(last: LastLook, waitingSince: number): number | null {
  const { data, error, dataUpdatedAt, errorUpdatedAt } = last;
  if (isFinalFailure(error) || (data?.status === 'live' && !data.isBroken)) return null;
  return Math.max(dataUpdatedAt, errorUpdatedAt) - waitingSince < SOON_FOR_MS ? LOOK_SOON_MS : LOOK_LATER_MS;
}
