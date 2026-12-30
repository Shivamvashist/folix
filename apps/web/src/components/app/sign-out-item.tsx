'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';

import { ROUTES } from '@/config/routes';
import { authClient } from '@/lib/auth-client';
import { forgetAccount } from '@/lib/browser-storage';

/** Signs out, and leaves nothing of the account in this browser for the next person. */
export function SignOutItem({ className }: { className: string }) {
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
    forgetAccount();
    // A full page load, so nothing about the account stays in memory.
    window.location.replace(ROUTES.home);
  }

  return (
    <>
      <button type="button" aria-disabled={isPending} onClick={handleSignOut} className={className}>
        <LogOut aria-hidden="true" />
        {isPending ? 'Signing out...' : state === 'failed' ? 'Try signing out again' : 'Sign out'}
      </button>
      {state === 'failed' ? (
        <p role="alert" className="px-3 pb-2 text-xs text-destructive">
          That did not work. You are still signed in.
        </p>
      ) : null}
    </>
  );
}
