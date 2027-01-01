'use client';

import { useState } from 'react';

import { OwnAddressProvider, type OwnAddressStart } from '@/components/address/own-address-context';
import { LiveNote } from '@/components/editor/live-note';
import { QueryProvider } from '@/components/providers/query-provider';
import { Switch } from '@/components/ui/switch';
import type { LiveStatus } from '@/hooks/use-live-page';

const STATUSES: readonly LiveStatus[] = ['current', 'behind', 'waiting', 'updating', 'failed'];

const NO_ADDRESS: OwnAddressStart = {
  pagesDomain: null,
  canConnect: false,
  usesSubdomain: false,
  domain: null,
  worksUntil: null,
  isWorking: false,
};

/** The switch, and every state of the note about the live page, for the style guide. */
export function LiveNoteDemo() {
  const [isOn, setIsOn] = useState(true);
  return (
    <QueryProvider>
      <OwnAddressProvider portfolioId="sample" start={NO_ADDRESS}>
        <div className="space-y-4">
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-4 text-sm font-medium">
            Publish updates automatically
            <Switch checked={isOn} onChange={(event) => setIsOn(event.target.checked)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STATUSES.map((status) => (
              <LiveNote
                key={status}
                page={{
                  slug: 'folix-sample',
                  status,
                  problem: null,
                  canUpdate: true,
                  needsPass: false,
                  update: () => undefined,
                }}
              />
            ))}
          </div>
        </div>
      </OwnAddressProvider>
    </QueryProvider>
  );
}
