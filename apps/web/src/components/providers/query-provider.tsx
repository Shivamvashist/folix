'use client';

import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';

import { APP_KEYS, type AppKey } from '@/lib/app-data';

declare module '@tanstack/react-query' {
  // Only an interface can add to one that a library has.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface Register {
    mutationMeta: {
      /** What a change makes out of date. Left out, it is the portfolios. */
      changes?: readonly AppKey[];
    };
  }
}

/**
 * Everything the browser asks the server for goes through TanStack Query, so every call gets the same
 * loading, error and retry behaviour, and the tabs of the app keep what they have shown
 * (docs/rules/02-architecture.md, "Data in the browser").
 */
function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Kept for as long as the app is open, so no tab ever starts from nothing again.
        gcTime: Infinity,
        refetchOnWindowFocus: false,
        retry: 1,
      },
      mutations: {
        // Server actions return expected failures as values. Only thrown errors (a dropped
        // connection, a server crash) reach here, and only those are worth retrying.
        retry: 1,
        retryDelay: 800,
      },
    },
    mutationCache: new MutationCache({
      // After any change, whatever shows it asks again: at once on screen, and when opened elsewhere.
      onSuccess: (_data, _input, _context, mutation) => {
        for (const key of mutation.meta?.changes ?? ['overview']) {
          void client.invalidateQueries({ queryKey: APP_KEYS[key] });
        }
      },
    }),
  });
  return client;
}

let browserClient: QueryClient | undefined;

/** One for each render on the server, so people never share it. One for the whole tab in the browser. */
function getQueryClient(): QueryClient {
  if (typeof window === 'undefined') return createQueryClient();
  return (browserClient ??= createQueryClient());
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(getQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
