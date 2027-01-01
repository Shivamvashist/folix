'use client';

import { CountBadge } from '@/components/app/count-badge';
import { AppDataBoundary } from '@/components/providers/app-data';
import { usePulse } from '@/hooks/use-app-data';

/** How many messages nobody has read yet. */
export function UnreadBadge({ className }: { className?: string }) {
  return (
    <AppDataBoundary fallback={null}>
      <Unread className={className} />
    </AppDataBoundary>
  );
}

function Unread({ className }: { className?: string }) {
  return <CountBadge count={usePulse().pulse.unread} what="Unread" className={className} />;
}
