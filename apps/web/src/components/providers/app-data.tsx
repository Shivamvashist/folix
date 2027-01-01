'use client';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, Suspense, use, useEffect, useState } from 'react';

import { APP_KEYS, type AppData } from '@/lib/app-data';
import { INBOX_KEY, toMessageLists } from '@/lib/message-lists';

const AppDataContext = createContext<Promise<AppData | null> | null>(null);

function fill(client: QueryClient, { overview, pulse, inbox }: AppData) {
  client.setQueryData(APP_KEYS.overview, overview);
  client.setQueryData(APP_KEYS.pulse, pulse);
  client.setQueryData(INBOX_KEY, toMessageLists(inbox.messages, inbox.hasMore));
}

/**
 * Hands the data of every tab to the browser. The layout starts reading it and does not wait, so the page
 * is there at once and the data streams in behind it, in the same answer.
 */
export function AppDataProvider({ data, children }: { data: Promise<AppData | null>; children: ReactNode }) {
  const client = useQueryClient();
  // The server sends it again after a refresh, and when someone comes back from outside the app.
  useEffect(() => {
    let isCurrent = true;
    data.then(
      (fresh) => {
        if (isCurrent && fresh) fill(client, fresh);
      },
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [client, data]);
  return <AppDataContext value={data}>{children}</AppDataContext>;
}

type AppDataBoundaryProps = {
  /** What holds the place on the very first load. Never shown again after that. */
  fallback: ReactNode;
  children: ReactNode;
};

/** Around whatever uses `useOverview()` or `usePulse()`: inside, the data is there. */
export function AppDataBoundary({ fallback, children }: AppDataBoundaryProps) {
  return (
    <Suspense fallback={fallback}>
      <Filled fallback={fallback}>{children}</Filled>
    </Suspense>
  );
}

function Filled({ fallback, children }: AppDataBoundaryProps) {
  const client = useQueryClient();
  const data = use(AppDataContext);
  if (!data) throw new Error('AppDataBoundary must be inside AppDataProvider');
  const [wasFilled] = useState(() => client.getQueryData(APP_KEYS.overview) !== undefined);
  // Nobody is signed in: the page is on its way to the sign-in screen.
  if (wasFilled) return children;
  return (
    <FirstFill data={data} fallback={fallback}>
      {children}
    </FirstFill>
  );
}

function FirstFill({ data, fallback, children }: AppDataBoundaryProps & { data: Promise<AppData | null> }) {
  const client = useQueryClient();
  const first = use(data);
  useState(() => {
    if (first && client.getQueryData(APP_KEYS.overview) === undefined) fill(client, first);
    return null;
  });
  return first ? children : fallback;
}
