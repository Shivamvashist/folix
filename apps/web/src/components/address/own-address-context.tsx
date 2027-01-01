'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useMemo, useState } from 'react';

import { usePremium } from '@/components/premium/premium-provider';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { getNextLook } from '@/lib/domain-looks';
import type { DomainState } from '@/lib/domain-state';
import { getPageAddress, type PageAddress } from '@/lib/page-address';
import { requestDomainCheck } from '@/lib/request-domain-check';

type Domain = Pick<DomainState, 'hostname' | 'status' | 'isBroken'>;

/** What the server knows about the addresses of a page when its editor opens. */
export type OwnAddressStart = {
  /** The domain whose subdomains are pages. Null while there is none to offer. */
  pagesDomain: string | null;
  /** Whether people can connect a domain of their own yet. */
  canConnect: boolean;
  usesSubdomain: boolean;
  domain: Domain | null;
  /** Until when own addresses work without a new pass. Null when there never was one. */
  worksUntil: string | null;
  /** They work now: a pass runs, or ended only a few days ago. */
  isWorking: boolean;
};

type OwnAddress = Omit<OwnAddressStart, 'domain'> & {
  portfolioId: string;
  domain: Domain | null;
  /** How the domain stands line by line, once it has been looked at. */
  state: DomainState | null;
  isLooking: boolean;
  /** When it was last looked at, in milliseconds. */
  lookedAt: number;
  /** Why the last look came to nothing. */
  failure: string | null;
  /** Until the next look, in milliseconds. Null when none is coming. */
  nextLookIn: number | null;
  lookNow: () => void;
  setUsesSubdomain: (usesSubdomain: boolean) => void;
  /** After connecting one, or null after taking it off. */
  setDomain: (state: DomainState | null) => void;
  /** Looks at a domain that is live too, while its window is open. */
  setIsWatching: (isWatching: boolean) => void;
};

const OwnAddressContext = createContext<OwnAddress | null>(null);

const LOOK_AGAIN_AFTER_MS = 8_000;

type OwnAddressProviderProps = { portfolioId: string; start: OwnAddressStart; children: ReactNode };

/** The addresses of one page beside its free one, for everything in the editor that shows or changes them. */
export function OwnAddressProvider({ portfolioId, start, children }: OwnAddressProviderProps) {
  const { isPremium } = usePremium();
  const queryClient = useQueryClient();
  const [usesSubdomain, setUsesSubdomain] = useState(start.usesSubdomain);
  const [asked, setAsked] = useState(start.domain);
  const [isWatching, setIsWatching] = useState(false);
  /** When somebody last began to wait for it: by opening its window, or by naming one. 0 while nobody does. */
  const [waitingSince, setWaitingSince] = useState(0);
  const queryKey = useMemo(() => ['portfolio', portfolioId, 'domain'], [portfolioId]);
  const isWorking = isPremium || start.isWorking;

  const check = useQuery({
    queryKey,
    queryFn: ({ signal }) => requestDomainCheck(portfolioId, signal),
    // One that is live is looked at while its window is open, one that is not as long as a pass can put it live.
    enabled: start.canConnect && asked !== null && (asked.status === 'live' ? isWatching : isPremium),
    staleTime: LOOK_AGAIN_AFTER_MS,
    refetchInterval: (query) => getNextLook(query.state, waitingSince) ?? false,
    refetchOnWindowFocus: true,
    retry: retryUnlessActionFailure,
  });
  const { data, error, isFetching, dataUpdatedAt, errorUpdatedAt, refetch } = check;
  const nextLookIn = getNextLook({ data, error, dataUpdatedAt, errorUpdatedAt }, waitingSince);
  // Taken off in another tab.
  const isGone = error instanceof ActionFailure && error.code === 'notFound';

  const value = useMemo<OwnAddress>(() => {
    const current = isGone ? null : asked;
    const state = current && data?.hostname === current.hostname ? data : null;
    return {
      ...start,
      portfolioId,
      isWorking,
      usesSubdomain,
      domain: current && {
        hostname: current.hostname,
        status: state?.status ?? current.status,
        isBroken: state?.isBroken ?? current.isBroken,
      },
      state,
      isLooking: isFetching,
      lookedAt: Math.max(dataUpdatedAt, errorUpdatedAt),
      failure: toFailureMessage(error),
      nextLookIn,
      lookNow: () => void refetch(),
      setUsesSubdomain,
      setDomain: (next) => {
        setWaitingSince(Date.now());
        setAsked(next && { hostname: next.hostname, status: next.status, isBroken: next.isBroken });
        if (next) queryClient.setQueryData(queryKey, next);
        else queryClient.removeQueries({ queryKey });
      },
      setIsWatching: (next) => {
        setIsWatching(next);
        setWaitingSince(next ? Date.now() : 0);
      },
    };
  }, [
    start,
    portfolioId,
    isWorking,
    usesSubdomain,
    asked,
    data,
    isFetching,
    dataUpdatedAt,
    errorUpdatedAt,
    error,
    isGone,
    nextLookIn,
    refetch,
    queryClient,
    queryKey,
  ]);
  return <OwnAddressContext value={value}>{children}</OwnAddressContext>;
}

export function useOwnAddress(): OwnAddress {
  const value = use(OwnAddressContext);
  if (!value) throw new Error('useOwnAddress must be used inside the portfolio editor.');
  return value;
}

/** Where visitors find the page at `slug` now, for links and for copying. */
export function usePageAddress(slug: string): PageAddress {
  const { isWorking, domain, usesSubdomain, pagesDomain } = useOwnAddress();
  const subdomain = usesSubdomain && pagesDomain ? `${slug}.${pagesDomain}` : null;
  // Nobody is sent to a domain that has stopped leading here.
  const ownHost = domain?.status === 'live' && !domain.isBroken ? domain.hostname : subdomain;
  return getPageAddress(slug, isWorking ? ownHost : null);
}
