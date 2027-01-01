import type { Metadata } from 'next';

import { TourScreen } from '@/components/tour/tour-screen';
import { ROUTES } from '@/config/routes';

export const metadata: Metadata = {
  title: 'See how it works',
  description:
    'Watch Folix read an example CV, build a portfolio website out of it, and then look around the finished page.',
  alternates: { canonical: ROUTES.howItWorks },
};

export default function HowItWorksPage() {
  return <TourScreen ending="account" />;
}
