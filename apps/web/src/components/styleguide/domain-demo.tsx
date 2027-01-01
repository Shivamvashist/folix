'use client';

import { DomainBar } from '@/components/address/domain-bar';
import { DomainLineCard } from '@/components/address/domain-line-card';
import type { DomainLine } from '@/lib/domain-state';

const LINES: readonly DomainLine[] = [
  { id: 'page', type: 'A', name: '@', value: '216.198.79.1', state: 'found', found: null },
  {
    id: 'www',
    type: 'CNAME',
    name: 'www',
    value: 'cname.vercel-dns-0.com',
    state: 'different',
    found: 'parked.example',
  },
  {
    id: 'proof',
    type: 'TXT',
    name: '_folix',
    value: 'folix-0123456789abcdef',
    state: 'missing',
    found: null,
  },
];

/** Connecting a domain: the address bar through its three steps, and a line in each of its states. */
export function DomainDemo() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        {(['name', 'pending', 'live'] as const).map((step) => (
          <div key={step} className="overflow-hidden rounded-3xl">
            <DomainBar name={step === 'name' ? 'shivam' : 'shivam.com'} step={step} />
          </div>
        ))}
      </div>
      <ul className="space-y-2.5">
        {LINES.map((line) => (
          <DomainLineCard key={line.id} line={line} />
        ))}
      </ul>
    </div>
  );
}
