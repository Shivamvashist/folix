'use client';

import { REPORT_REASONS } from '@folix/schema';
import { MailCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';
import { z } from 'zod';

import { BannedNotice } from '@/components/auth/banned-notice';
import { GitHubIcon, GoogleIcon } from '@/components/auth/provider-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ACCOUNT_DELETED_PARAM,
  BAN_REASON_PARAM,
  BANNED_ERROR,
  DEFAULT_SIGNED_IN_ROUTE,
  ROUTES,
} from '@/config/routes';
import { authClient } from '@/lib/auth-client';
import { getSafeRedirectPath } from '@/lib/safe-redirect';

type SocialProvider = 'google' | 'github';

type LoginFormProps = {
  /** Sign-in methods with keys configured on the server. */
  socialProviders: readonly SocialProvider[];
  /** Whether the server can send sign-in links. */
  isEmailEnabled: boolean;
  /** Where a banned person can write to. */
  contactEmail: string | null;
};

type Status =
  | { kind: 'idle' }
  | { kind: 'pending'; method: SocialProvider | 'email' }
  | { kind: 'sent'; email: string }
  | { kind: 'error'; message: string };

const PROVIDER_LABELS: Record<SocialProvider, string> = {
  google: 'Continue with Google',
  github: 'Continue with GitHub',
};

const GENERIC_ERROR = 'Something went wrong. Please try again.';
const LIMIT_ERROR = 'Too many attempts. Wait a while and try again.';
const OFFLINE_ERROR = 'We could not reach Folix. Check your connection and try again.';
const emailSchema = z.email();

/** Why a sign-in that left this page came back without working. */
function getReturnMessage(code: string | null): string {
  switch (code?.toLowerCase()) {
    case 'invalid_token':
    case 'expired_token':
      return 'That sign-in link has expired or was already used. Enter your email for a new one.';
    case 'account_not_linked':
      return 'That email address already has a Folix account. Sign in the way you did before.';
    default:
      return 'That sign-in did not complete. Please try again.';
  }
}

export function LoginForm({ socialProviders, isEmailEnabled, contactEmail }: LoginFormProps) {
  const searchParams = useSearchParams();
  const isBanned = searchParams.get('error') === BANNED_ERROR;
  const banReason = REPORT_REASONS.find((reason) => reason === searchParams.get(BAN_REASON_PARAM));
  const emailId = useId();
  const errorId = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>(() =>
    // A provider sign-in or an email link that fails comes back here with ?error=.
    searchParams.has('error') && !isBanned
      ? { kind: 'error', message: getReturnMessage(searchParams.get('error')) }
      : { kind: 'idle' },
  );

  const callbackURL = getSafeRedirectPath(searchParams.get('next'), DEFAULT_SIGNED_IN_ROUTE);
  const isPending = status.kind === 'pending';
  // Coming back after a failure keeps the page they were on their way to.
  const next = searchParams.get('next');
  const errorCallbackURL = next ? `${ROUTES.login}?next=${encodeURIComponent(next)}` : ROUTES.login;

  async function handleSocialSignIn(provider: SocialProvider) {
    if (isPending) return;
    setStatus({ kind: 'pending', method: provider });
    try {
      const { error } = await authClient.signIn.social({ provider, callbackURL, errorCallbackURL });
      // On success the browser is already navigating to the provider.
      if (error) setStatus({ kind: 'error', message: error.status === 429 ? LIMIT_ERROR : GENERIC_ERROR });
    } catch {
      setStatus({ kind: 'error', message: OFFLINE_ERROR });
    }
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setStatus({ kind: 'error', message: 'Enter a valid email address.' });
      return;
    }

    setStatus({ kind: 'pending', method: 'email' });
    try {
      const { error } = await authClient.signIn.magicLink({
        email: parsed.data,
        callbackURL,
        errorCallbackURL,
      });
      if (!error) setStatus({ kind: 'sent', email: parsed.data });
      else setStatus({ kind: 'error', message: error.status === 429 ? LIMIT_ERROR : GENERIC_ERROR });
    } catch {
      setStatus({ kind: 'error', message: OFFLINE_ERROR });
    }
  }

  if (status.kind === 'sent') {
    return (
      <div role="status" className="rounded-2xl border border-border bg-card p-6 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand-text">
          <MailCheck aria-hidden="true" className="size-5" />
        </span>
        <p className="mt-4 font-display text-xl font-semibold tracking-tight">Check your inbox</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We sent a sign-in link to{' '}
          <span className="font-medium break-all text-foreground">{status.email}</span>. It expires in 10
          minutes.
        </p>
        <Button variant="ghost" className="mt-4" onClick={() => setStatus({ kind: 'idle' })}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* The ways to sign in stay: somebody may have another account. */}
      {isBanned ? <BannedNotice reason={banReason ?? 'other'} contactEmail={contactEmail} /> : null}
      {searchParams.has(ACCOUNT_DELETED_PARAM) ? (
        <p role="status" className="rounded-2xl bg-muted px-4 py-3.5 text-sm leading-relaxed">
          Your account and everything in it is deleted. Thank you for trying Folix.
        </p>
      ) : null}
      {socialProviders.length > 0 ? (
        <>
          <div className="space-y-3">
            {socialProviders.map((provider) => (
              <Button
                key={provider}
                type="button"
                variant="outline"
                className="w-full gap-2.5"
                disabled={isPending}
                aria-busy={status.kind === 'pending' && status.method === provider}
                onClick={() => handleSocialSignIn(provider)}
              >
                {provider === 'google' ? (
                  <GoogleIcon className="size-4" />
                ) : (
                  <GitHubIcon className="size-4" />
                )}
                {PROVIDER_LABELS[provider]}
              </Button>
            ))}
          </div>

          {isEmailEnabled ? (
            <div className="flex items-center gap-3" role="separator">
              <span className="h-px flex-1 bg-border" />
              <span className="font-mono text-xs tracking-wide text-muted-foreground uppercase">or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          ) : null}
        </>
      ) : null}

      {isEmailEnabled ? (
        <form onSubmit={handleEmailSubmit} noValidate className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor={emailId}>Email</Label>
            <Input
              id={emailId}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              disabled={isPending}
              aria-invalid={status.kind === 'error'}
              aria-describedby={status.kind === 'error' ? errorId : undefined}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <Button type="submit" variant="brand" className="w-full" disabled={isPending}>
            {status.kind === 'pending' && status.method === 'email'
              ? 'Sending link...'
              : 'Email me a sign-in link'}
          </Button>
        </form>
      ) : socialProviders.length === 0 ? (
        <p className="rounded-2xl bg-muted px-4 py-3.5 text-sm">
          Signing in is not available right now. Please try again later.
        </p>
      ) : null}

      <p id={errorId} role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
        {status.kind === 'error' ? status.message : null}
      </p>
    </div>
  );
}
