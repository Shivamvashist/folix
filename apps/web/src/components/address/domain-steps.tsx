'use client';

import { ArrowUpRight } from 'lucide-react';

import { DomainLineCard } from '@/components/address/domain-line-card';
import { useOwnAddress } from '@/components/address/own-address-context';
import { LookRing } from '@/components/address/look-ring';
import { RemoveDomain } from '@/components/address/remove-domain';
import { usePremium } from '@/components/premium/premium-provider';
import { Button, buttonVariants } from '@/components/ui/button';
import { IS_PREMIUM_ON } from '@/config/premium';

const WORDS = ['no', 'one', 'two', 'three', 'four'];

/** The second step: what to copy, and which of it has arrived. */
export function DomainSteps({ titleId, onChange }: { titleId: string; onChange: () => void }) {
  const { domain, state, isLooking, lookedAt, nextLookIn, failure, lookNow } = useOwnAddress();
  const lines = state?.lines ?? [];
  const provider = state?.provider ?? null;
  const { isPremium, ask } = usePremium();
  const found = lines.filter((line) => line.state === 'found').length;

  if (!isPremium) {
    return (
      <div>
        <h2
          id={titleId}
          tabIndex={-1}
          className="font-display text-2xl leading-tight font-semibold tracking-tight text-balance break-words outline-none sm:text-[1.75rem]"
        >
          {domain?.hostname} {IS_PREMIUM_ON ? 'waits for a pass' : 'is not in use'}
        </h2>
        <p className="mt-2.5 leading-relaxed text-muted-foreground">
          Your pass ended before the domain was ready.{' '}
          {IS_PREMIUM_ON
            ? 'With a new one we go on where you left off: what you have added to its settings stays there.'
            : 'Your page stays at its free address.'}
        </p>
        {IS_PREMIUM_ON ? (
          <Button
            size="lg"
            className="mt-6 max-sm:w-full"
            onClick={() => ask({ feature: 'address', place: 'publish' })}
          >
            See the passes
          </Button>
        ) : null}
        <div className="mt-6 border-t border-border pt-3">
          <RemoveDomain hostname={domain?.hostname ?? ''} isLive={false} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2
        id={titleId}
        tabIndex={-1}
        className="font-display text-2xl leading-tight font-semibold tracking-tight outline-none sm:text-[1.75rem]"
      >
        {lines.length > 0 ? `Copy these ${WORDS[lines.length] ?? lines.length} lines` : 'One moment'}
      </h2>
      <p className="mt-2.5 leading-relaxed text-muted-foreground">
        {lines.length === 0
          ? 'We are finding out what your domain needs.'
          : provider
            ? `Your domain is looked after by ${provider.name}. Open its DNS settings there and add each line.`
            : 'Open the DNS settings where you bought your domain, and add each line.'}{' '}
        {provider?.hint}
      </p>
      {provider?.url ? (
        <a
          href={provider.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-4' })}
        >
          Open {provider.name}
          <ArrowUpRight aria-hidden="true" />
        </a>
      ) : null}

      <ul className="mt-5 space-y-2.5" aria-busy={lines.length === 0}>
        {lines.length > 0
          ? lines.map((line) => <DomainLineCard key={line.id} line={line} />)
          : [0, 1, 2].map((line) => (
              <li key={line} className="h-27 rounded-2xl bg-muted motion-safe:animate-pulse" />
            ))}
      </ul>

      {state?.problem === 'conflict' ? (
        <p role="alert" className="mt-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm leading-relaxed">
          All lines are there, but something else for the same name gets in the way. Delete other lines of the
          type A, AAAA or CNAME with the same name as the first one.
        </p>
      ) : state?.problem === 'refused' ? (
        <p role="alert" className="mt-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm leading-relaxed">
          You have done everything right. Something on our side holds it up, and we have been told. We keep
          trying.
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted py-2.5 pr-2.5 pl-4">
        <p role="status" className="flex min-w-0 items-center gap-3 text-sm">
          <LookRing key={lookedAt} isLooking={isLooking} durationMs={nextLookIn} />
          {isLooking || (lines.length === 0 && !failure)
            ? 'Looking...'
            : failure
              ? failure
              : `${found} of ${lines.length} found so far.`}
        </p>
        <Button size="sm" variant="outline" onClick={lookNow} disabled={isLooking}>
          Look now
        </Button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        This often takes a few minutes, and now and then a few hours. You can close this window: we keep
        looking for two weeks.
      </p>
      <div className="mt-4 flex flex-wrap gap-1 border-t border-border pt-3">
        <Button variant="ghost" size="sm" onClick={onChange}>
          Another domain
        </Button>
        <RemoveDomain hostname={domain?.hostname ?? ''} isLive={false} />
      </div>
    </div>
  );
}
