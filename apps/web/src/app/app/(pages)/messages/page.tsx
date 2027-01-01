import type { Metadata } from 'next';

import { SignedInOnly } from '@/components/app/signed-in-only';
import { MessagesScreen } from '@/components/messages/messages-screen';
import { AppDataBoundary } from '@/components/providers/app-data';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { getMessageRoute, MESSAGE_PARAM, ROUTES } from '@/config/routes';

export const metadata: Metadata = { title: 'Messages' };

/** Everything visitors wrote to the owner, to read, find, answer and put away. */
export default function MessagesPage({ searchParams }: PageProps<'/app/messages'>) {
  // A link in an email leads to one message, also by way of the sign-in screen.
  const returnTo = searchParams.then(({ [MESSAGE_PARAM]: id }) =>
    typeof id === 'string' ? getMessageRoute(id) : ROUTES.messages,
  );
  return (
    <>
      <SignedInOnly returnTo={returnTo} />
      <PageHeader
        title={
          <>
            They <Highlight>wrote</Highlight> to you.
          </>
        }
        description="Messages from the Contact section of your pages."
      />
      <div className="mt-6">
        <AppDataBoundary
          fallback={
            <div
              aria-busy="true"
              aria-label="Loading your messages"
              className="h-[calc(100svh-var(--bar)-11rem)] min-h-[30rem] animate-pulse rounded-3xl bg-muted"
            />
          }
        >
          <MessagesScreen />
        </AppDataBoundary>
      </div>
    </>
  );
}
