import type { Metadata } from 'next';

import { Tour } from '@/components/tour/tour';
import { TourOutro } from '@/components/tour/tour-outro';
import { ROUTES } from '@/config/routes';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';

export const metadata: Metadata = {
  title: 'See how it works',
  description:
    'Watch Folix read an example CV, build a portfolio website out of it, and then look around the finished page.',
  alternates: { canonical: ROUTES.howItWorks },
};

/** Public, and outside the marketing layout: the tour has a bar of its own and fills the window. */
export default function HowItWorksPage() {
  return (
    <Tour fontClassName={TEMPLATE_FONT_CLASS}>
      <TourOutro />
    </Tour>
  );
}
