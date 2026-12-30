import type { Metadata } from 'next';
import { Suspense } from 'react';

import { MessagesScreen } from '@/components/messages/messages-screen';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { getMessageRoute, MESSAGE_PARAM, ROUTES } from '@/config/routes';
import { requireUser } from '@/server/auth/session';
import { countMyUnreadMessages, findMyMessage, listMyMessages } from '@/server/engagement/messages-data';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';

export const metadata: Metadata = { title: 'Messages' };

/** Everything visitors wrote to the owner, to read, find, answer and put away. */
export default function MessagesPage({ searchParams }: PageProps<'/app/messages'>) {
  return (
    <>
      <PageHeader
        title={
          <>
            They <Highlight>wrote</Highlight> to you.
          </>
        }
        description="Messages from the Contact section of your pages."
      />
      <div className="mt-6">
        <Suspense
          fallback={
            <div
              aria-busy="true"
              aria-label="Loading your messages"
              className="h-[calc(100svh-var(--bar)-11rem)] min-h-[30rem] animate-pulse rounded-3xl bg-muted"
            />
          }
        >
          <Messages searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Messages({ searchParams }: Pick<PageProps<'/app/messages'>, 'searchParams'>) {
  const param = (await searchParams)[MESSAGE_PARAM];
  const openId = typeof param === 'string' ? param : undefined;
  await requireUser(openId ? getMessageRoute(openId) : ROUTES.messages);
  const [firstPage, linked, unreadCount, portfolios] = await Promise.all([
    listMyMessages({ view: 'inbox' }),
    findMyMessage(openId),
    countMyUnreadMessages(),
    listMyPortfolios(),
  ]);
  return (
    <MessagesScreen
      firstPage={firstPage}
      linked={linked}
      unreadCount={unreadCount}
      pages={portfolios.map((portfolio) => ({
        id: portfolio.id,
        name: portfolio.slug ? `/${portfolio.slug}` : portfolio.name || 'Untitled portfolio',
      }))}
    />
  );
}
