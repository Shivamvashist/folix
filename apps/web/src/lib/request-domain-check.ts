import { ROUTES } from '@/config/routes';
import { ActionFailure } from '@/lib/action-failure';
import type { ActionErrorCode } from '@/lib/action-result';
import type { DomainState } from '@/lib/domain-state';

const CODES: Partial<Record<number, ActionErrorCode>> = {
  401: 'unauthenticated',
  404: 'notFound',
  409: 'conflict',
  429: 'rateLimited',
};

/** Has the server look at the domain of a portfolio. It puts the page on it when everything is there. */
export async function requestDomainCheck(portfolioId: string, signal: AbortSignal): Promise<DomainState> {
  const response = await fetch(ROUTES.api.domain, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ portfolioId }),
    signal,
  });
  if (response.ok) return (await response.json()) as DomainState;
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  const message = body?.error?.message;
  throw message
    ? new ActionFailure(message, CODES[response.status])
    : new Error('The domain could not be checked.');
}
