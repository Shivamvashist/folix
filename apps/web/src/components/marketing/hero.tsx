import { ArrowRight } from 'lucide-react';

import { Container } from '@/components/layout/container';
import { HeroMachine } from '@/components/marketing/hero-machine';
import { LinkButton } from '@/components/shared/link-button';
import { ROUTES } from '@/config/routes';
import { HERO } from '@/content/marketing';

/**
 * The page reads as an edited draft: the generic word is struck out with a margin note,
 * and the replacement is highlighted. That is the product in one headline.
 */
export function Hero() {
  return (
    // Over what follows it: the camera goes into the machine, and nothing may shine through.
    <section aria-labelledby="hero-title" className="relative z-10 overflow-x-clip">
      <div aria-hidden="true" className="ruled absolute inset-0 -z-10" />

      <Container className="grid items-center gap-x-10 gap-y-14 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:pt-6 lg:pb-14">
        <div>
          <h1 id="hero-title" className="font-display text-display font-semibold">
            <span className="block animate-rise whitespace-nowrap [animation-delay:80ms]">
              {HERO.titleLead}
            </span>

            {/* The struck-out draft. Decorative: the heading reads "Your career, written well." */}
            <span aria-hidden="true" className="relative block w-fit animate-rise [animation-delay:160ms]">
              <span className="text-muted-foreground/45">{HERO.titleStruck}</span>
              <span className="absolute top-[54%] right-[-3%] left-[-3%] h-[0.07em] origin-left animate-strike rounded-full bg-foreground" />
              <span className="note absolute top-[2%] left-[108%] hidden -rotate-6 whitespace-nowrap sm:block">
                {HERO.struckNote}
                <svg
                  viewBox="0 0 60 40"
                  fill="none"
                  className="absolute top-[85%] -left-9 h-8 w-12 stroke-current"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M56 4C38 6 18 14 8 34" />
                  <path d="M6 20l2 14 13-5" />
                </svg>
              </span>
            </span>

            <span className="block animate-rise whitespace-nowrap [animation-delay:240ms]">
              <span className="highlight highlight-animated text-brand-foreground">{HERO.titleAccent}</span>
            </span>
          </h1>

          <p className="mt-8 max-w-xl animate-rise text-lead text-muted-foreground [animation-delay:320ms]">
            {HERO.description}
          </p>

          <div className="mt-9 flex animate-rise flex-col gap-3 [animation-delay:400ms] sm:flex-row sm:items-center">
            {/* Until Folix opens (decision 298). */}
            <LinkButton href={ROUTES.waitlist} variant="brand" size="lg" className="w-full sm:w-auto">
              {HERO.primaryCta}
              <ArrowRight aria-hidden="true" />
            </LinkButton>
            <LinkButton href={ROUTES.howItWorks} variant="outline" size="lg" className="w-full sm:w-auto">
              {HERO.secondaryCta}
            </LinkButton>
          </div>

          <p className="mt-5 animate-rise text-sm text-muted-foreground [animation-delay:480ms]">
            {HERO.footnote}
          </p>
        </div>

        <HeroMachine tour={ROUTES.howItWorks} />
      </Container>
    </section>
  );
}
