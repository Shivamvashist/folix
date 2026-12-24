import type { Metadata } from 'next';

import { getLegalRobots, LegalPage } from '@/components/legal/legal-page';
import { ROUTES } from '@/config/routes';
import { PRIVACY } from '@/content/privacy';

export const metadata: Metadata = {
  title: PRIVACY.title,
  description: PRIVACY.lead,
  alternates: { canonical: ROUTES.privacy },
  robots: getLegalRobots(),
};

export default function PrivacyPage() {
  return <LegalPage document={PRIVACY} other={{ href: ROUTES.terms, label: 'Read the terms of use' }} />;
}
