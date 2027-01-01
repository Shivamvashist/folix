import { ArrowRight } from 'lucide-react';

import { Container } from '@/components/layout/container';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight, Note } from '@/components/shared/marks';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';
import { TOUR } from '@/content/tour';

const { outro } = TOUR;

/** After the example page: what just happened, and the way to do it for real. */
export function TourOutro() {
  return (
    <section aria-labelledby="outro-title" className="border-t border-border py-20 sm:py-28">
      <Container className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <Note className="-rotate-3 text-3xl">{outro.note}</Note>
          <h2 id="outro-title" className="mt-4 font-display text-title font-semibold">
            {outro.title[0]} <Highlight className="whitespace-nowrap">{outro.title[1]}</Highlight>
          </h2>
          <p className="mt-6 max-w-md text-lead text-muted-foreground">{outro.lead}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href={ROUTES.login} variant="brand" size="lg">
              {outro.cta}
              <ArrowRight aria-hidden="true" />
            </LinkButton>
            <LinkButton href={ROUTES.home} variant="outline" size="lg">
              {outro.more}
            </LinkButton>
          </div>
          {IS_PREMIUM_ON ? null : <p className="mt-5 text-sm text-muted-foreground">{outro.soon}</p>}
        </div>
        <ol className="divide-y divide-border border-y border-border">
          {outro.steps.map((step, index) => (
            <li key={step.name} className="grid grid-cols-[3rem_1fr] py-6">
              <span aria-hidden="true" className="font-hand text-3xl leading-none text-brand-text">
                {index + 1}
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold tracking-tight">{step.name}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
