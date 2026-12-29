'use client';

import { CircleCheck } from 'lucide-react';
import { useState } from 'react';

import { ReportedPageCard } from '@/components/moderation/reported-page-card';
import { TakeDownForm } from '@/components/moderation/take-down-form';
import { TakenDownRow } from '@/components/moderation/taken-down-row';
import { SectionHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import type { ModerationQueue } from '@/server/moderation/moderation-data';

/** The moderation screen: what is waiting, what is down, and a way to act without a report. */
export function ModerationBoard({ queue }: { queue: ModerationQueue }) {
  // Said here, not in the card, because the card is gone once its page is dealt with.
  const [notice, setNotice] = useState('');

  return (
    <div className="space-y-14">
      <section aria-labelledby="reported-title">
        <SectionHeader
          id="reported-title"
          title="Waiting for a look"
          meta={`${queue.reported.length} ${queue.reported.length === 1 ? 'page' : 'pages'}`}
        />
        <p role="status" className="mt-2 min-h-6 text-sm text-success">
          {notice}
        </p>
        {queue.reported.length === 0 ? (
          <Panel tone="dashed" className="mt-3 flex items-center gap-4">
            <CircleCheck aria-hidden="true" className="size-6 shrink-0 text-success" />
            <div>
              <p className="font-display text-xl font-semibold tracking-tight">All clear.</p>
              <p className="mt-0.5 text-muted-foreground">New reports show up here.</p>
            </div>
          </Panel>
        ) : (
          <ul className="mt-3 space-y-4">
            {queue.reported.map((page) => (
              <li key={page.portfolioId}>
                <ReportedPageCard page={page} onDone={setNotice} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="down-title">
        <SectionHeader
          id="down-title"
          title="Taken down"
          description="The owner still has their draft, and cannot publish anything until you decide. Put a page back online if it was a mistake, or let the owner publish again once they have fixed it."
        />
        {queue.takenDown.length === 0 ? (
          <p className="mt-5 text-muted-foreground">No page is down right now.</p>
        ) : (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {queue.takenDown.map((page) => (
              <TakenDownRow key={page.portfolioId} page={page} onDone={setNotice} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="address-title">
        <SectionHeader
          id="address-title"
          title="Take down by address"
          description="For a page someone told you about in another way."
        />
        <div className="mt-6">
          <TakeDownForm onDone={setNotice} />
        </div>
      </section>
    </div>
  );
}
