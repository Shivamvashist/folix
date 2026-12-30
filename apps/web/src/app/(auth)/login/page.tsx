import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { ForgetSignedIn } from '@/components/auth/forget-signed-in';
import { LoginForm } from '@/components/auth/login-form';
import { DEFAULT_SIGNED_IN_ROUTE, ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { env } from '@/env';
import { getSafeRedirectPath } from '@/lib/safe-redirect';
import { getEnabledSocialProviders, isEmailSignInEnabled } from '@/server/auth/auth';
import { getCurrentUser } from '@/server/auth/session';

export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  const socialProviders = getEnabledSocialProviders();

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Welcome to {SITE.name}</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        Sign in or create an account. No password needed.
      </p>

      <div className="mt-8">
        {/* The form reads the URL (?next=, ?error=), so it renders behind a boundary. */}
        <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-muted" />}>
          <LoginForm
            socialProviders={socialProviders}
            isEmailEnabled={isEmailSignInEnabled()}
            contactEmail={env.CONTACT_EMAIL ?? null}
          />
        </Suspense>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        By signing in you accept our{' '}
        <Link href={ROUTES.terms} className="font-medium text-foreground underline underline-offset-4">
          terms
        </Link>
        . Our{' '}
        <Link href={ROUTES.privacy} className="font-medium text-foreground underline underline-offset-4">
          privacy policy
        </Link>{' '}
        says what we keep and why.
      </p>

      <Suspense fallback={null}>
        <RedirectIfSignedIn searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Sends a signed-in visitor to where they were going, without blocking the page for everyone else. */
async function RedirectIfSignedIn({ searchParams }: Pick<PageProps<'/login'>, 'searchParams'>) {
  const [user, { next }] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) return <ForgetSignedIn />;
  redirect(getSafeRedirectPath(Array.isArray(next) ? next[0] : next, DEFAULT_SIGNED_IN_ROUTE) as Route);
}
