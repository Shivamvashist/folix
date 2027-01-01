import type { PremiumFeature } from '@folix/schema';
import { Check } from 'lucide-react';

import { PremiumScene } from '@/components/premium/premium-scene';
import { Reveal } from '@/components/shared/reveal';
import { PREMIUM_ORDER, PREMIUM_WORDS } from '@/content/premium';

/** Two wide ones and three narrow ones, so five tiles fill two rows. */
const WIDTHS: Record<PremiumFeature, string> = {
  templates: 'lg:col-span-3',
  address: 'lg:col-span-3',
  badge: 'lg:col-span-2',
  portfolios: 'lg:col-span-2',
  stats: 'md:col-span-2 lg:col-span-2',
};

/** What everybody has, next to what a pass adds. */
export function PremiumFeatures({ slug }: { slug: string }) {
  return (
    <section aria-labelledby="premium-features">
      <h2 id="premium-features" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        What a pass opens
      </h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Making a page, editing it, publishing it, reading your CV and getting messages are free, and stay
        free.
      </p>
      <ul className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {PREMIUM_ORDER.map((feature, index) => {
          const { name, free, premium } = PREMIUM_WORDS[feature];
          return (
            <Reveal as="li" key={feature} delay={(index % 3) * 0.06} className={WIDTHS[feature]}>
              <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card">
                <PremiumScene feature={feature} slug={slug} className="h-52 sm:h-56" />
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl font-semibold tracking-tight">{name}</h3>
                  <dl className="mt-3 space-y-2 text-[0.9375rem] leading-snug">
                    <div className="flex gap-2.5">
                      <dt className="w-13 shrink-0 text-muted-foreground">Free</dt>
                      <dd className="text-muted-foreground">{free}</dd>
                    </div>
                    <div className="flex gap-2.5">
                      <dt className="flex w-13 shrink-0 items-start">
                        <span className="foil grid size-5 place-items-center rounded-full text-pass">
                          <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                        </span>
                        <span className="sr-only">With a pass</span>
                      </dt>
                      <dd className="font-medium">{premium}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
