import { ArrowRight } from 'lucide-react';

import { Container } from '@/components/layout/container';
import { LinkButton } from '@/components/shared/link-button';
import { Note, Struck } from '@/components/shared/marks';
import { Reveal } from '@/components/shared/reveal';
import { ROUTES } from '@/config/routes';
import { FINAL_CTA } from '@/content/marketing';

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="py-24 sm:py-36">
      <Container>
        <Reveal className="mx-auto max-w-4xl text-center">
          <Note className="-rotate-3 text-3xl">{FINAL_CTA.note}</Note>
          {/* The struck phrase is decorative, so the label carries the full sentence for screen readers. */}
          <h2
            id="cta-title"
            aria-label={`${FINAL_CTA.titleLead} ${FINAL_CTA.titleAccent}`}
            className="mt-5 font-display text-display font-semibold"
          >
            {FINAL_CTA.titleLead} <Struck>{FINAL_CTA.titleAccent}</Struck>
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-lead text-muted-foreground">{FINAL_CTA.description}</p>
          {/* Until Folix opens (decision 298). */}
          <LinkButton href={ROUTES.waitlist} variant="brand" size="lg" className="mt-9">
            {FINAL_CTA.cta}
            <ArrowRight aria-hidden="true" />
          </LinkButton>
        </Reveal>
      </Container>
    </section>
  );
}
