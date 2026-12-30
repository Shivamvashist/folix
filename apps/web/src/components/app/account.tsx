import 'server-only';

import { AccountMenu } from '@/components/app/account-menu';
import { AdminNavLink } from '@/components/app/sidebar-nav';
import { findAdmin } from '@/server/auth/admin';
import { getCurrentUser } from '@/server/auth/session';
import { countMyUnreadMessages } from '@/server/engagement/messages-data';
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

const BADGE =
  'flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[0.6875rem] font-semibold text-brand-foreground tabular-nums';

function Count({ count, what, className }: { count: number; what: string; className: string }) {
  if (count === 0) return null;
  return (
    <span className={`${BADGE} ${className}`}>
      <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
      <span className="sr-only">
        {what}: {count}
      </span>
    </span>
  );
}

export async function UnreadBadge({ className = '' }: { className?: string }) {
  if (!(await getCurrentUser())) return null;
  return <Count count={await countMyUnreadMessages()} what="Unread" className={className} />;
}

/** Reports and takedowns. Nobody else sees that this exists. */
export async function AdminNav({ badgeClassName }: { badgeClassName: string }) {
  if (!(await getCurrentUser())) return null;
  const count = await getMyModerationCount();
  if (count === null) return null;
  return (
    <div className="mt-4 border-t border-border pt-4">
      <AdminNavLink badge={<Count count={count} what="Reported pages" className={badgeClassName} />} />
    </div>
  );
}
