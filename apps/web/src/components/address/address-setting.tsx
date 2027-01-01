'use client';

import { ChevronRight, Globe } from 'lucide-react';
import { useState } from 'react';

import { DomainWindow } from '@/components/address/domain-window';
import { useOwnAddress } from '@/components/address/own-address-context';
import { SettingSwitch } from '@/components/editor/setting-switch';
import { usePremium } from '@/components/premium/premium-provider';
import { PremiumTag } from '@/components/premium/premium-tag';
import { Button } from '@/components/ui/button';
import { IS_PREMIUM_ON } from '@/config/premium';
import { formatLongDay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { setUsesSubdomainAction } from '@/server/addresses/set-uses-subdomain.action';

const ROW =
  'group/row flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border px-3.5 py-2.5 text-left transition-colors outline-none hover:border-foreground/30 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50';

type AddressSettingProps = {
  /** The address the portfolio holds, or null before it has one. */
  slug: string | null;
  className?: string;
};

/**
 * The addresses a page can have beside its free one: a subdomain of ours, and a domain of its owner. Nothing
 * while premium is switched off and there is none.
 */
export function AddressSetting({ slug, className }: AddressSettingProps) {
  const { isPremium, ask } = usePremium();
  const own = useOwnAddress();
  const { pagesDomain, canConnect, usesSubdomain, domain } = own;
  const [isOpen, setIsOpen] = useState(false);
  const askForPass = () => ask({ feature: 'address', place: 'publish' });
  const hasOne = usesSubdomain || domain !== null;
  // One that was never ready has not ended, and is told about in its window.
  const wasShown = usesSubdomain || domain?.status === 'live';

  if (!isPremium && !hasOne) {
    if (!IS_PREMIUM_ON) return null;
    return (
      <div className={className}>
        <button type="button" onClick={askForPass} className={ROW}>
          <Globe aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
              Your own address
              <PremiumTag />
            </span>
            <span className="block truncate text-sm text-muted-foreground">
              Like {slug ?? 'your-name'}.com
            </span>
          </span>
          <Arrow />
        </button>
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      {isPremium || !wasShown ? null : <EndedNote slug={slug} onKeep={askForPass} />}
      {pagesDomain && slug && (isPremium || usesSubdomain) ? (
        <SettingSwitch
          label={
            <span className="min-w-0 font-mono text-[0.8125rem] break-all">
              {slug}.{pagesDomain}
            </span>
          }
          hint={
            usesSubdomain
              ? 'Your page shows here too.'
              : 'A shorter address for the same page, ready at once.'
          }
          isOn={usesSubdomain}
          onChange={own.setUsesSubdomain}
          canChange={(next) => {
            if (next && !isPremium) askForPass();
            return !next || isPremium;
          }}
          save={(next) => setUsesSubdomainAction({ portfolioId: own.portfolioId, usesSubdomain: next })}
        />
      ) : null}
      {canConnect || domain ? (
        <button type="button" onClick={() => setIsOpen(true)} aria-haspopup="dialog" className={ROW}>
          <Globe aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">
            <span
              className={cn('block truncate text-sm font-medium', domain && 'font-mono text-[0.8125rem]')}
            >
              {domain?.hostname ?? 'Connect your domain'}
            </span>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              {domain === null ? (
                'One you bought anywhere'
              ) : domain.status === 'pending' && !isPremium ? (
                IS_PREMIUM_ON ? (
                  'Waits for a new pass'
                ) : (
                  'Not in use now'
                )
              ) : domain.isBroken && own.isWorking ? (
                <>
                  <span aria-hidden="true" className="size-2 rounded-full bg-destructive" />
                  Has stopped leading here
                </>
              ) : domain.status === 'live' ? (
                <>
                  <span aria-hidden="true" className="size-2 rounded-full bg-success" />
                  {own.isWorking ? 'Your page is here' : 'Leads to your free address'}
                </>
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-foreground/50 motion-safe:animate-pulse"
                  />
                  Waiting for its settings
                </>
              )}
            </span>
          </span>
          <Arrow />
        </button>
      ) : null}
      {isPremium && !canConnect && !pagesDomain && !domain ? (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Your own address</span> opens soon, and your pass
          covers it from the first day.
        </p>
      ) : null}
      {isOpen ? <DomainWindow onClose={() => setIsOpen(false)} /> : null}
    </div>
  );
}

const Arrow = () => (
  <ChevronRight
    aria-hidden="true"
    className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-out-expo group-hover/row:translate-x-0.5"
  />
);

/** After a pass has ended: until when the address works, or that it rests. */
function EndedNote({ slug, onKeep }: { slug: string | null; onKeep: () => void }) {
  const { isWorking, worksUntil } = useOwnAddress();
  const free = slug ? `folix/${slug}` : 'your free address';
  return (
    <div className="rounded-2xl bg-muted px-3.5 py-3 text-sm">
      <p>
        {isWorking && worksUntil
          ? `Your pass has ended. Your own address works until ${formatLongDay(worksUntil)}, and then leads to ${free}.`
          : `Your own address leads to ${free} for now.${IS_PREMIUM_ON ? ' With a new pass it shows your page again.' : ''}`}
      </p>
      {IS_PREMIUM_ON ? (
        <Button size="sm" variant="outline" className="mt-2.5" onClick={onKeep}>
          {isWorking ? 'Keep it' : 'Bring it back'}
        </Button>
      ) : null}
    </div>
  );
}
