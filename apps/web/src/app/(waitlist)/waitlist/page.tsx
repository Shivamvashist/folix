import type { Metadata } from 'next';
import Link from 'next/link';

import { Logo } from '@/components/brand/logo';
import { Container } from '@/components/layout/container';
import { Highlight } from '@/components/shared/marks';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { VisitBeacon } from '@/components/shared/visit-beacon';
import { WaitlistForm } from '@/components/waitlist/waitlist-form';
import { WaitlistHero } from '@/components/waitlist/waitlist-hero';
import { ROUTES, WAITLIST_FORM_ID } from '@/config/routes';
import { SITE } from '@/config/site';
import { WAITLIST } from '@/content/waitlist';

const { form, footer } = WAITLIST;

export const metadata: Metadata = {
  title: 'Join the waitlist',
  description: 'Drop a CV, get a website. Join the waitlist and be the first to hear when Folix opens.',
  alternates: { canonical: ROUTES.waitlist },
};

/**
 * The page that is shared before Folix opens. One thing to try and one thing to fill in, and no way
 * off it but the privacy policy.
 */
export default function WaitlistPage() {
  return (
    <>
      <header className="relative z-20 transition-opacity duration-300 in-[body:has([data-machine-inside])]:opacity-0 in-[body:has([data-machine-inside])]:delay-1000">
        <Container className="flex h-19 items-center justify-between">
          <Logo />
          <ThemeToggle className="-mr-3" />
        </Container>
      </header>

      <main id="main" className="flex-1">
        <WaitlistHero />
        <section
          id={WAITLIST_FORM_ID}
          aria-labelledby="join-title"
          className="border-t border-border bg-muted/50 py-16"
        >
          <Container>
            <div className="mx-auto max-w-xl text-center">
              <h2 id="join-title" className="font-display text-title font-semibold">
                {form.title[0]} <Highlight>{form.title[1]}</Highlight>
              </h2>
              <p className="mx-auto mt-4 text-lead text-balance text-muted-foreground">{form.lead}</p>
            </div>
            <div className="mt-8">
              <WaitlistForm />
            </div>
          </Container>
        </section>
      </main>

      <footer className="border-t border-border">
        <Container className="flex h-16 items-center justify-between text-sm text-muted-foreground">
          <p>&copy; {SITE.name}</p>
          <Link
            href={ROUTES.privacy}
            className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {footer.privacy}
          </Link>
        </Container>
      </footer>
      <VisitBeacon area="waitlist" />
    </>
  );
}
