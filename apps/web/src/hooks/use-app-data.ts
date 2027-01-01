'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { APP_KEYS, type Overview, type Pulse } from '@/lib/app-data';
import { readAppApi } from '@/lib/read-app-api';

/** Its owner changes it, and every change here asks again by itself. The rest is for other devices. */
const OVERVIEW_FRESH_MS = 5 * 60_000;
/** Visits and messages come from others. Often enough to feel alive, rarely enough to let the database sleep. */
const PULSE_FRESH_MS = 30_000;
const PULSE_EVERY_MS = 2 * 60_000;

/** One description, because everything that reads it shares one answer. */
export const OVERVIEW_QUERY = queryOptions({
  queryKey: APP_KEYS.overview,
  queryFn: ({ signal }) => readAppApi<Overview>('overview', {}, signal),
  staleTime: OVERVIEW_FRESH_MS,
  refetchOnWindowFocus: true,
});

/** The portfolios and the name to greet. Use it inside `AppDataBoundary`. */
export function useOverview(): Overview {
  const { data } = useQuery(OVERVIEW_QUERY);
  if (!data) throw new Error('useOverview must be inside AppDataBoundary');
  return data;
}

type PulseState = {
  pulse: Pulse;
  /** When it was last read, in milliseconds. */
  updatedAt: number;
  isUpdating: boolean;
  hasFailed: boolean;
  update: () => void;
};

/** Visits and messages, which refresh by themselves while the tab is looked at. Inside `AppDataBoundary`. */
export function usePulse(): PulseState {
  const query = useQuery({
    queryKey: APP_KEYS.pulse,
    queryFn: ({ signal }) => readAppApi<Pulse>('pulse', {}, signal),
    staleTime: PULSE_FRESH_MS,
    refetchInterval: PULSE_EVERY_MS,
    refetchOnWindowFocus: true,
  });
  if (!query.data) throw new Error('usePulse must be inside AppDataBoundary');
  return {
    pulse: query.data,
    updatedAt: query.dataUpdatedAt,
    isUpdating: query.isFetching,
    hasFailed: query.isRefetchError,
    update: () => void query.refetch(),
  };
}
