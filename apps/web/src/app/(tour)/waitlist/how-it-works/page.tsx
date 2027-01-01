import type { Metadata } from 'next';

import { TourScreen } from '@/components/tour/tour-screen';
import { ROUTES } from '@/config/routes';

// The same tour as `/how-it-works`, which is the one for search engines. An address of its own, so a
// reload or a shared link still ends at the waitlist.
export const metadata: Metadata = {
  title: 'See how it works',
  description: 'Watch Folix read an example CV and build a portfolio website out of it.',
  alternates: { canonical: ROUTES.howItWorks },
  robots: { index: false },
};

export default function WaitlistTourPage() {
  return <TourScreen ending="waitlist" />;
}
