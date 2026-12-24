import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ModerationBoard } from '@/components/moderation/moderation-board';
import { PageHeader } from '@/components/shared/page-header';
import { getModerationQueue } from '@/server/moderation/moderation-data';

export const metadata: Metadata = { title: 'Moderation' };

/** Reports and takedowns, for admins. The whole page waits for the check, so nobody else sees a title. */
export default function ModerationPage() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" aria-label="Loading" className="h-96 animate-pulse rounded-3xl bg-muted" />
      }
    >
      <Moderation />
    </Suspense>
  );
}

async function Moderation() {
  const queue = await getModerationQueue();
  return (
    <>
      <PageHeader
        eyebrow="Moderation"
        title="Reports"
        description="What visitors have told us about public pages, the most harmful first."
      />
      <div className="mt-12">
        <ModerationBoard queue={queue} />
      </div>
    </>
  );
}
