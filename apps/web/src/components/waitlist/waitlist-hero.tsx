import { Container } from '@/components/layout/container';
import { HeroMachine } from '@/components/marketing/hero-machine';
import { Highlight, Struck } from '@/components/shared/marks';
import { JoinLink } from '@/components/waitlist/join-link';
import { ROUTES } from '@/config/routes';
import { WAITLIST } from '@/content/waitlist';

const { hero } = WAITLIST;

/** What Folix does in five words, beside the machine that does it. */
export function WaitlistHero() {
  return (
    // Over what follows it: the camera goes into the machine, and nothing may shine through.
    <section aria-labelledby="waitlist-title" className="relative z-10 overflow-x-clip">
      <div aria-hidden="true" className="ruled absolute inset-0 -z-10" />
      <Container className="grid items-center gap-x-10 gap-y-14 pt-10 pb-16 sm:pt-14 lg:min-h-[calc(100svh-4.75rem)] lg:grid-cols-[1.15fr_0.85fr] lg:pt-2 lg:pb-12">
        <div>
          <h1 id="waitlist-title" className="font-display text-display font-semibold">
            {/* Over the line below: its highlight would cut off the tail of the p. */}
            <span className="relative z-10 block animate-rise [animation-delay:80ms]">
              {hero.title[0]}
            </span>{' '}
            <span className="block animate-rise whitespace-nowrap [animation-delay:160ms]">
              <Highlight isAnimated>{hero.title[1]}</Highlight>
            </span>
          </h1>
          <p className="mt-8 max-w-lg animate-rise text-lead text-muted-foreground [animation-delay:240ms]">
            {hero.lead}
          </p>
          <div className="mt-9 animate-rise [animation-delay:320ms]">
            <JoinLink />
          </div>
          <p className="mt-7 max-w-xl animate-rise leading-relaxed font-medium [animation-delay:400ms]">
            {hero.craft}{' '}
            <Struck className="whitespace-nowrap text-muted-foreground">{hero.craftStruck}</Struck>
            <span className="sr-only">{hero.craftSpoken}</span>
          </p>
        </div>
        <HeroMachine tour={ROUTES.waitlistTour} />
      </Container>
    </section>
  );
}
