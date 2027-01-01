'use client';

import { ArrowUpRight } from 'lucide-react';

import { DomainLineCard } from '@/components/address/domain-line-card';
import { useOwnAddress } from '@/components/address/own-address-context';
import { RemoveDomain } from '@/components/address/remove-domain';
import { CopyButton } from '@/components/shared/copy-button';
import { buttonVariants } from '@/components/ui/button';
import { toHostUrl } from '@/lib/page-address';

type DomainLiveProps = { titleId: string; onRemoved: () => void };

/** The last step: it works. Says so too when somebody has changed the settings of the domain since. */
export function DomainLive({ titleId, onRemoved }: DomainLiveProps) {
  const { domain, state, isWorking } = useOwnAddress();
  const hostname = domain?.hostname ?? '';
  const isBroken = domain?.isBroken ?? false;
  const url = toHostUrl(hostname);

  return (
    <div>
      <h2
        id={titleId}
        tabIndex={-1}
        className="font-display text-2xl leading-tight font-semibold tracking-tight text-balance break-words outline-none sm:text-[1.75rem]"
      >
        {isBroken ? `${hostname} has stopped leading here` : `This is ${hostname} now`}
      </h2>
      <p className="mt-2.5 leading-relaxed text-muted-foreground">
        {isBroken
          ? state?.problem === 'conflict'
            ? 'This line is there, but another one of the type A, AAAA or CNAME with the same name gets in its way. Delete the other one and your page is there again.'
            : 'Its settings have changed. Put this line back and your page is there again. Your free address works all the time.'
          : isWorking
            ? 'Your page is here, and search engines are told that this is its address. Your free address goes on working. In the first minutes a browser may still warn you, until the security is ready.'
            : 'It leads to your free address until you have a new pass.'}
      </p>
      {isBroken ? (
        <ul className="mt-5">
          {(state?.lines ?? []).map((line) => (
            <DomainLineCard key={line.id} line={line} />
          ))}
        </ul>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ size: 'lg', className: 'max-sm:w-full' })}
          >
            Open it
            <ArrowUpRight aria-hidden="true" />
          </a>
          <CopyButton text={url} label="Copy link" />
        </div>
      )}
      <div className="mt-6 border-t border-border pt-3">
        <RemoveDomain hostname={hostname} isLive onRemoved={onRemoved} />
      </div>
    </div>
  );
}
