import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { DeleteAccount } from '@/components/settings/delete-account';
import { OtherDevices } from '@/components/settings/other-devices';
import { ProfileForm } from '@/components/settings/profile-form';
import { LinkButton } from '@/components/shared/link-button';
import { PageHeader, SectionHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { countMyOtherSessions, requireUser } from '@/server/auth/session';
import { getMyModerationCount } from '@/server/moderation/moderation-data';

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

        <div className="space-y-4">
          <section aria-labelledby="appearance-title">
            <Panel>
              <SectionHeader id="appearance-title" title="Appearance" />
              <div className="mt-5 flex items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">Light or dark. Saved in this browser.</p>
                <ThemeToggle className="border border-border" />
              </div>
            </Panel>
          </section>
          <section aria-labelledby="devices-title">
            <Panel>
              <SectionHeader id="devices-title" title="Signed in" />
              <div className="mt-2">
                <Suspense fallback={<div className="h-5 w-40 animate-pulse rounded-full bg-muted" />}>
                  <MyOtherDevices />
                </Suspense>
              </div>
            </Panel>
          </section>
          <Suspense fallback={null}>
            <ModerationLink />
          </Suspense>
        </div>

        <section aria-labelledby="data-title" className="lg:col-start-1">
          <Panel>
            <SectionHeader
              id="data-title"
              title="Your data"
              description="One file with your details, portfolios, visits and messages."
            />
            {/* A plain link: this is a file from the server, not a page the router can open. */}
            <a href={ROUTES.api.accountExport} className={cn(buttonVariants({ variant: 'outline' }), 'mt-6')}>
              <Download aria-hidden="true" />
              Download my data
            </a>
            <div className="mt-8 border-t border-border pt-8">
              <h3 className="font-medium">Delete your account</h3>
              <p className="mt-1 mb-5 text-sm text-muted-foreground">
                Removes your account and everything in it. You may want to download your data first.
              </p>
              <Suspense fallback={<div className="h-11 w-44 animate-pulse rounded-full bg-muted" />}>
                <DeleteMyAccount />
              </Suspense>
            </div>
          </Panel>
        </section>
      </div>
    </>
  );
}

async function Profile() {
  const user = await requireUser(ROUTES.settings);
  return <ProfileForm initialName={user.name} email={user.email} />;
}

async function DeleteMyAccount() {
  const user = await requireUser(ROUTES.settings);
  return <DeleteAccount accountId={user.id} />;
}

async function MyOtherDevices() {
  await requireUser(ROUTES.settings);
  return <OtherDevices count={await countMyOtherSessions()} />;
}

/** Only admins see that this exists. */
async function ModerationLink() {
  await requireUser(ROUTES.settings);
  const count = await getMyModerationCount();
  if (count === null) return null;
  return (
    <section aria-labelledby="moderation-title">
      <Panel>
        <SectionHeader id="moderation-title" title="Moderation" />
        <p className="mt-2 text-sm text-muted-foreground">
          {count === 0
            ? 'No reported pages are waiting.'
            : `${count} reported ${count === 1 ? 'page is' : 'pages are'} waiting for a look.`}
        </p>
        <LinkButton href={ROUTES.moderation} variant="outline" className="mt-5">
          Open reports
        </LinkButton>
      </Panel>
    </section>
  );
}
