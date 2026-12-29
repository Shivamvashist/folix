'use client';

import { useMutation } from '@tanstack/react-query';
import { Check } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { signOutOthersAction } from '@/server/account/sign-out-others.action';

/** Where else the account is signed in, and one press to end all of it. */
export function OtherDevices({ count }: { count: number }) {
  const signOut = useMutation({
    mutationFn: async () => {
      const result = await signOutOthersAction();
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
  });
  const failure = toFailureMessage(signOut.error);

  if (signOut.isSuccess) {
    return (
      <p role="status" className="flex items-center gap-1.5 text-sm text-success">
        <Check aria-hidden="true" className="size-4 shrink-0" />
        Done. You are signed in only here.
      </p>
    );
  }
  if (count === 0) {
    return <p className="text-sm text-muted-foreground">You are signed in only here.</p>;
  }
  return (
    <>
      <p className="text-sm text-muted-foreground">
        You are also signed in on {count} other {count === 1 ? 'browser or device' : 'browsers or devices'}.
      </p>
      <Button
        variant="outline"
        className="mt-5"
        disabled={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        {signOut.isPending ? 'Signing out...' : 'Sign out everywhere else'}
      </Button>
      {failure ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {failure}
        </p>
      ) : null}
    </>
  );
}
