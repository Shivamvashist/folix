import { ROUTES } from '@/config/routes';
import { ActionFailure } from '@/lib/action-failure';

type Params = Record<string, string | null | undefined>;

/**
 * Reads from `/api/app`. Signed out somewhere else, it leads to the sign-in screen and back here
 * afterwards: what is on screen could not be refreshed any more.
 */
export async function readAppApi<TData>(
  path: string,
  params: Params = {},
  signal?: AbortSignal,
): Promise<TData> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const response = await fetch(`/api/app/${path}${query.size > 0 ? `?${query}` : ''}`, { signal });
  if (response.ok) return (await response.json()) as TData;
  if (response.status === 401) {
    const here = window.location.pathname + window.location.search;
    // A full page load on purpose: nothing of the account that is signed out stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${ROUTES.login}?next=${encodeURIComponent(here)}`);
  }
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  // A 5xx is worth another try. What the server refuses stays refused.
  if (response.status < 500 && body?.error?.message) throw new ActionFailure(body.error.message);
  throw new Error(`/api/app/${path} answered ${response.status}`);
}
