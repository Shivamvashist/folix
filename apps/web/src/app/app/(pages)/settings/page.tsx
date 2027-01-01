import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ThemeSwitch } from '@/components/app/theme-switch';
import { SettingsPremium } from '@/components/premium/settings-premium';
import { DeleteAccount } from '@/components/settings/delete-account';
import { OtherDevices } from '@/components/settings/other-devices';
import { ProfileForm } from '@/components/settings/profile-form';
import { SettingsRow } from '@/components/settings/settings-row';
import { PageHeader } from '@/components/shared/page-header';
import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { countMyOtherSessions, requireUser } from '@/server/auth/session';
import { getMyAccess } from '@/server/premium/access';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Your account" description="Your details, how Folix looks for you, and your data." />

      <div className="mt-8 max-w-6xl divide-y divide-border">
        <SettingsRow id="profile-title" title="Profile" description="Who you are to Folix.">
          <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-muted" />}>
            <Profile />
          </Suspense>
        </SettingsRow>

        <SettingsRow
          id="premium-title"
          title="Premium"
          description="What your account can do, and until when."
        >
          <Suspense fallback={<div className="h-11 animate-pulse rounded-full bg-muted" />}>
            <MyPremium />
          </Suspense>
        </SettingsRow>

        <SettingsRow
          id="appearance-title"
          title="Appearance"
          description="Light or dark. Saved in this browser."
        >
          <ThemeSwitch className="max-w-xs" />
        </SettingsRow>

        <SettingsRow
          id="devices-title"
          title="Signed in"
          description="Browsers and devices that can open your account right now."
        >
          <Suspense fallback={<div className="h-5 w-40 animate-pulse rounded-full bg-muted" />}>
            <MyOtherDevices />
          </Suspense>
        </SettingsRow>

        <SettingsRow
          id="data-title"
          title="Your data"
          description="One file with your details, portfolios, visits and messages."
        >
          {/* A plain link: this is a file from the server, not a page the router can open. */}
          <a href={ROUTES.api.accountExport} className={buttonVariants({ variant: 'outline' })}>
            <Download aria-hidden="true" />
            Download my data
          </a>
        </SettingsRow>

        <SettingsRow
          id="delete-title"
          title="Delete your account"
          description="Removes your account and everything in it. You may want to download your data first."
        >
          <Suspense fallback={<div className="h-11 w-44 animate-pulse rounded-full bg-muted" />}>
            <DeleteMyAccount />
          </Suspense>
        </SettingsRow>
      </div>
    </>
  );
}

async function Profile() {
  const user = await requireUser(ROUTES.settings);
  return <ProfileForm initialName={user.name} email={user.email} />;
}

async function MyPremium() {
  await requireUser(ROUTES.settings);
  return <SettingsPremium access={await getMyAccess()} />;
}

async function DeleteMyAccount() {
  const user = await requireUser(ROUTES.settings);
  return <DeleteAccount accountId={user.id} />;
}

async function MyOtherDevices() {
  await requireUser(ROUTES.settings);
  return <OtherDevices count={await countMyOtherSessions()} />;
}
