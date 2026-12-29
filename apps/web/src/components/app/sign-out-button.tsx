'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { authClient } from '@/lib/auth-client';
import { clearSavedDrafts } from '@/lib/browser-storage';

/** Signs out, and leaves nothing of the account in this browser for the next person. */
export function SignOutButton() {
  const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle');
  const isPending = state === 'pending';

  async function handleSignOut() {
    if (isPending) return;
    setState('pending');
    // A lost connection throws instead of answering. Either way they are still signed in.
    const isSignedOut = await authClient.signOut().then(
      ({ error }) => !error,
      () => false,
    );
    if (!isSignedOut) {
      setState('failed');
      return;
    }
    clearSavedDrafts();
    // A full page load, so nothing about the account stays in memory.
    window.location.replace(ROUTES.home);
  }

  return (
    <>
      <Button variant="ghost" className="px-3.5" disabled={isPending} onClick={handleSignOut}>
        <LogOut aria-hidden="true" />
        <span className={state === 'failed' ? undefined : 'max-sm:sr-only'}>
          {isPending ? 'Signing out...' : state === 'failed' ? 'Try again' : 'Sign out'}
        </span>
      </Button>
      <span role="status" className="sr-only">
        {state === 'failed' ? 'You are still signed in. Try signing out again.' : ''}
      </span>
    </>
  );
}
