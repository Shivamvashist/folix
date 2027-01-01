import 'server-only';

import { AccountMenu } from '@/components/app/account-menu';
import { CountBadge } from '@/components/app/count-badge';
import { AdminNavLink } from '@/components/app/sidebar-nav';
import { findAdmin } from '@/server/auth/admin';
import { getCurrentUser } from '@/server/auth/session';
import { getMyModerationCount } from '@/server/moderation/moderation-data';

/**
 * The parts of the shell that depend on who is there. Each renders inside its own `<Suspense>`, and
 * shows nothing when nobody is signed in: the page itself then leads to the sign-in screen.
 */

export async function Account({ place }: { place: 'sidebar' | 'bar' }) {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <AccountMenu name={user.name} email={user.email} isAdmin={(await findAdmin()) !== null} place={place} />
  );
}

/** Reports and takedowns. Nobody else sees that this exists. */
export async function AdminNav({ badgeClassName }: { badgeClassName: string }) {
  if (!(await getCurrentUser())) return null;
  const count = await getMyModerationCount();
  if (count === null) return null;
  return (
    <div className="mt-4 border-t border-border pt-4">
      <AdminNavLink badge={<CountBadge count={count} what="Reported pages" className={badgeClassName} />} />
    </div>
  );
}
