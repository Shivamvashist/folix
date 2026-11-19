'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';

/**
 * Client-side server calls (mutations, live checks) go through TanStack Query, so every one
 * gets the same loading, error and retry behaviour. Page data is still read on the server:
 * this cache holds only what the browser asks for itself (docs/rules/02-architecture.md).
 */
function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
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
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  // One client per browser tab, created once. Never shared between users on the server.
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
