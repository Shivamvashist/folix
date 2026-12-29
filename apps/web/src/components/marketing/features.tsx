import { Container } from '@/components/layout/container';
import { SectionHeading } from '@/components/layout/section-heading';
import { FEATURE_VISUALS } from '@/components/marketing/feature-visuals';
import { LampGrid } from '@/components/shared/lamp-grid';
import { LampSheet } from '@/components/shared/lamp-sheet';
import { Reveal } from '@/components/shared/reveal';
import { type FeatureId, FEATURES } from '@/content/marketing';
import { cn } from '@/lib/utils';

/** Pencilled on the back of the two wide cards, the ones with room for it. */
const MARKS: Partial<Record<FeatureId, string>> = { caseStudy: '\u00b6', analytics: 'hello?' };

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="overflow-x-clip py-20 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="features-title"
            eyebrow={FEATURES.eyebrow}
            title={FEATURES.title}
            description={FEATURES.description}
            className="max-w-3xl"
          />
        </Reveal>

        <LampGrid className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.items.map((feature, index) => (
            <Reveal
              as="li"
              key={feature.id}
              delay={(index % 3) * 0.07}
              className={cn('h-full', feature.isWide && 'lg:col-span-2')}
            >
              <LampSheet
                mark={MARKS[feature.id]}
                markClassName="items-center justify-end pt-10 pr-9 text-7xl max-lg:hidden"
                className="flex flex-col justify-between gap-10"
              >
                <div aria-hidden="true" className="rounded-2xl bg-muted/60 p-4">
                  {FEATURE_VISUALS[feature.id]()}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight">{feature.name}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{feature.description}</p>
                </div>
              </LampSheet>
            </Reveal>
          ))}
        </LampGrid>
      </Container>
    </section>
  );
}
