import { Container } from '@/components/layout/container';
import { SectionHeading } from '@/components/layout/section-heading';
import { FEATURE_VISUALS } from '@/components/marketing/feature-visuals';
import { Reveal } from '@/components/shared/reveal';
import { FEATURES } from '@/content/marketing';
import { cn } from '@/lib/utils';

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="py-20 sm:py-28">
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

        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.items.map((feature, index) => (
            <Reveal
              as="li"
              key={feature.id}
              delay={(index % 3) * 0.07}
              className={cn('h-full', feature.isWide && 'lg:col-span-2')}
            >
              <div className="group flex h-full flex-col justify-between gap-10 rounded-3xl border border-border bg-card p-7 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div aria-hidden="true" className="rounded-2xl bg-muted/60 p-4">
                  {FEATURE_VISUALS[feature.id]()}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight">{feature.name}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{feature.description}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}
