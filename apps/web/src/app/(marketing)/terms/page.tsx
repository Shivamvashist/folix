import type { Metadata } from 'next';

import { getLegalRobots, LegalPage } from '@/components/legal/legal-page';
import { ROUTES } from '@/config/routes';
import { TERMS } from '@/content/terms';

export const metadata: Metadata = {
  title: TERMS.title,
  description: TERMS.lead,
  alternates: { canonical: ROUTES.terms },
  robots: getLegalRobots(),
};

export default function TermsPage() {
  return <LegalPage document={TERMS} other={{ href: ROUTES.privacy, label: 'Read the privacy policy' }} />;
}
