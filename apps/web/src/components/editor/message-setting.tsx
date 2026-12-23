'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useId, useState } from 'react';

import { SidebarGroup } from '@/components/editor/sidebar-group';
import { ROUTES } from '@/config/routes';
import { setAcceptsMessagesAction } from '@/server/engagement/set-accepts-messages.action';

class SettingFailure extends Error {}

/**
 * Whether visitors see "Send a message" under the public page. Messages arrive in the Dashboard.
 * The switch moves at once; if the save fails it moves back and says why. Takes effect on the
 * live page straight away, with no need to publish again.
 */
export function MessageSetting({
  portfolioId,
  initialAcceptsMessages,
}: {
  portfolioId: string;
  initialAcceptsMessages: boolean;
}) {
  const hintId = useId();
  const [accepts, setAccepts] = useState(initialAcceptsMessages);

  const save = useMutation({
    mutationFn: async (next: boolean) => {
      const result = await setAcceptsMessagesAction({ portfolioId, acceptsMessages: next });
      if (!result.ok) throw new SettingFailure(result.error.message);
    },
    retry: (failureCount, error) => !(error instanceof SettingFailure) && failureCount < 1,
    onMutate: (next) => setAccepts(next),
    onError: (_error, next) => setAccepts(!next),
  });

  return (
    <SidebarGroup title="Messages">
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        Visitors can message me
        <input
          type="checkbox"
          className="size-5 accent-foreground"
          checked={accepts}
          disabled={save.isPending}
          aria-describedby={hintId}
          onChange={(event) => save.mutate(event.target.checked)}
        />
      </label>
      <p id={hintId} className="mt-1.5 text-sm text-muted-foreground">
        {accepts ? (
          <>
            A &ldquo;Send a message&rdquo; link sits under your page. Messages arrive in your{' '}
            <Link
              href={ROUTES.dashboard}
              className="font-medium text-foreground underline underline-offset-4"
            >
              dashboard
            </Link>
            .
          </>
        ) : (
          'Visitors cannot write to you from your page. Your email shows only if you chose to show it.'
        )}
      </p>
      {save.isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {save.error instanceof SettingFailure
            ? save.error.message
            : 'That setting did not save. Check your connection and try again.'}
        </p>
      ) : null}
    </SidebarGroup>
  );
}
