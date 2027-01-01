import 'server-only';

import { type ReactNode, Suspense } from 'react';

import { requireUser } from '@/server/auth/session';

/**
 * The check every signed-in page starts with, for pages whose data comes from the browser. It shows
 * nothing and holds nothing up. Signed out, it leads to the sign-in screen and back to `returnTo`.
 */
export function SignedInOnly({ returnTo }: { returnTo: string | Promise<string> }): ReactNode {
  return (
    <Suspense fallback={null}>
      <Check returnTo={returnTo} />
    </Suspense>
  );
}

async function Check({ returnTo }: { returnTo: string | Promise<string> }) {
  await requireUser(await returnTo);
  return null;
}
