'use client';

import { SLUG_HOLD_DAYS } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DELETE_ACCOUNT_WORD } from '@/config/account';
import { ACCOUNT_DELETED_PARAM, ROUTES } from '@/config/routes';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { clearSavedDrafts } from '@/lib/browser-storage';
import { deleteAccountAction } from '@/server/account/delete-account.action';

/** Deletes the account, after saying what goes and asking for a typed word. */
export function DeleteAccount({ accountId }: { accountId: string }) {
  const inputId = useId();
  const [isConfirming, setIsConfirming] = useState(false);
  const [typed, setTyped] = useState('');

  const remove = useMutation({
    mutationFn: async () => {
      const result = await deleteAccountAction({ accountId, confirmation: typed });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
    onSuccess: () => {
      clearSavedDrafts();
      // A full page load, so nothing about the account stays in memory.
      window.location.replace(`${ROUTES.login}?${ACCOUNT_DELETED_PARAM}=1`);
    },
  });
  const failure = toFailureMessage(remove.error);
  const isMatch = typed.trim().toLowerCase() === DELETE_ACCOUNT_WORD;
  // Success leads to another page. Until it opens, the form stays as it was: working.
  const isBusy = remove.isPending || remove.isSuccess;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isMatch && !isBusy) remove.mutate();
  }

  if (!isConfirming) {
    return (
      <Button variant="destructive" onClick={() => setIsConfirming(true)}>
        Delete my account
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-destructive">
        <li>Your portfolios go offline at once, and their drafts, visits and messages are deleted.</li>
        <li>Your addresses are kept free for {SLUG_HOLD_DAYS} days, so nobody can pose as you.</li>
        <li>This cannot be undone. We cannot bring anything back.</li>
      </ul>
      <div className="max-w-xs space-y-2">
        <Label htmlFor={inputId}>Type &ldquo;{DELETE_ACCOUNT_WORD}&rdquo; to confirm</Label>
        <Input
          id={inputId}
          value={typed}
          autoFocus
          maxLength={50}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          disabled={isBusy}
          onChange={(event) => setTyped(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="destructive" disabled={!isMatch || isBusy}>
          {isBusy ? 'Deleting...' : 'Delete everything'}
        </Button>
        <Button
          variant="ghost"
          disabled={isBusy}
          onClick={() => {
            setIsConfirming(false);
            setTyped('');
            remove.reset();
          }}
        >
          Keep my account
        </Button>
      </div>
      {failure ? (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      ) : null}
    </form>
  );
}
