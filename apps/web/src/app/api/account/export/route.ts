import { getAccountExport } from '@folix/db';
import { redirect } from 'next/navigation';

import { ROUTES } from '@/config/routes';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { checkRateLimit, getRetryHeaders } from '@/server/rate-limit/rate-limit';

/**
 * Downloads everything stored about the signed-in account as one JSON file. People reach it by
 * following a link, so a signed-out visitor is sent to sign in, not shown an error as JSON.
 */
export async function GET(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) redirect(ROUTES.login);

  const limit = await checkRateLimit('accountExport', user.id);
  if (!limit.isAllowed) {
    return new Response('You have downloaded your data many times. Try again in an hour.', {
      status: 429,
      headers: { ...getRetryHeaders(limit), 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const data = await getAccountExport(db, user.id);
  if (!data) redirect(ROUTES.login);

  const exportedAt = new Date();
  const body = JSON.stringify({ exportedAt, ...data }, null, 2);
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="folix-data-${exportedAt.toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
