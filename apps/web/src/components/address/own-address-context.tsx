'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, use, useMemo, useState } from 'react';

import { usePremium } from '@/components/premium/premium-provider';
import { retryUnlessActionFailure } from '@/lib/action-failure';
import type { DomainState } from '@/lib/domain-state';
import { getPageAddress, type PageAddress } from '@/lib/page-address';
import { requestDomainCheck } from '@/lib/request-domain-check';

type Domain = Pick<DomainState, 'hostname' | 'status'>;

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
  hasFailed: boolean;
  lookNow: () => void;
  setUsesSubdomain: (usesSubdomain: boolean) => void;
  /** After connecting one, or null after taking it off. */
  setDomain: (state: DomainState | null) => void;
  /** Looks at a domain that is live too, while its window is open. */
  setIsWatching: (isWatching: boolean) => void;
};

const OwnAddressContext = createContext<OwnAddress | null>(null);

/** How often a domain that is not ready is looked at, while the tab is. Coming back to the tab looks at once. */
export const LOOK_EVERY_MS = 30_000;
const LOOK_AGAIN_AFTER_MS = 8_000;

type OwnAddressProviderProps = { portfolioId: string; start: OwnAddressStart; children: ReactNode };

/** The addresses of one page beside its free one, for everything in the editor that shows or changes them. */
export function OwnAddressProvider({ portfolioId, start, children }: OwnAddressProviderProps) {
  const { isPremium } = usePremium();
  const queryClient = useQueryClient();
  const [usesSubdomain, setUsesSubdomain] = useState(start.usesSubdomain);
  const [asked, setAsked] = useState(start.domain);
  const [isWatching, setIsWatching] = useState(false);
  const queryKey = useMemo(() => ['portfolio', portfolioId, 'domain'], [portfolioId]);
  const isWorking = isPremium || start.isWorking;

  const check = useQuery({
    queryKey,
    queryFn: ({ signal }) => requestDomainCheck(portfolioId, signal),
    enabled: start.canConnect && asked !== null && (isWatching || (isPremium && asked.status === 'pending')),
    staleTime: LOOK_AGAIN_AFTER_MS,
    refetchInterval: (query) => (query.state.data?.status === 'live' ? false : LOOK_EVERY_MS),
    refetchOnWindowFocus: true,
    retry: retryUnlessActionFailure,
  });
  const { data, isFetching, dataUpdatedAt, isError, refetch } = check;

  const value = useMemo<OwnAddress>(() => {
    const state = asked && data?.hostname === asked.hostname ? data : null;
    return {
      ...start,
      portfolioId,
      isWorking,
      usesSubdomain,
      domain: asked && { hostname: asked.hostname, status: state?.status ?? asked.status },
      state,
      isLooking: isFetching,
      lookedAt: dataUpdatedAt,
      hasFailed: isError,
      lookNow: () => void refetch(),
      setUsesSubdomain,
      setDomain: (next) => {
        setAsked(next && { hostname: next.hostname, status: next.status });
        if (next) queryClient.setQueryData(queryKey, next);
        else queryClient.removeQueries({ queryKey });
      },
      setIsWatching,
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
    isError,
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
  const ownHost = domain?.status === 'live' ? domain.hostname : subdomain;
  return getPageAddress(slug, isWorking ? ownHost : null);
}
