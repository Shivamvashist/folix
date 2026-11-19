import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ProfileForm } from '@/components/settings/profile-form';
import { PageHeader, SectionHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { requireUser } from '@/server/auth/session';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Your account"
        description="Your details and how Folix looks for you."
      />

      <div className="mt-12 grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start">
        <section aria-labelledby="profile-title">
          <Panel>
            <SectionHeader id="profile-title" title="Profile" />
            <div className="mt-6">
              <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-muted" />}>
                <Profile />
              </Suspense>
            </div>
          </Panel>
        </section>

        <section aria-labelledby="appearance-title">
          <Panel>
            <SectionHeader id="appearance-title" title="Appearance" />
            <div className="mt-5 flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">Light or dark. Saved in this browser.</p>
              <ThemeToggle className="border border-border" />
            </div>
          </Panel>
        </section>
      </div>
    </>
  );
}

async function Profile() {
  const user = await requireUser();
  return <ProfileForm initialName={user.name} email={user.email} />;
}
