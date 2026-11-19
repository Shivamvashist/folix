import { Container } from '@/components/layout/container';
import { Reveal } from '@/components/shared/reveal';
import { PRINCIPLES } from '@/content/marketing';

export function Principles() {
  return (
    <section id="principles" aria-labelledby="principles-title" className="px-3 sm:px-5">
      <div className="mx-auto max-w-[88rem] rounded-[2rem] bg-inverse py-20 text-inverse-foreground sm:rounded-[2.75rem] sm:py-28">
        <Container>
          <h2
            id="principles-title"
            className="font-mono text-xs tracking-[0.16em] text-inverse-muted uppercase"
          >
            {PRINCIPLES.eyebrow}
          </h2>

          <ol className="mt-12 grid gap-14 md:grid-cols-2 md:gap-16">
            {PRINCIPLES.items.map((principle, index) => (
              <Reveal as="li" key={principle.title} delay={index * 0.1}>
                <p aria-hidden="true" className="font-hand text-4xl leading-none text-brand">
                  rule {index + 1}
                </p>
                <h3 className="mt-4 font-display text-title font-semibold">{principle.title}</h3>
                <p className="mt-6 max-w-lg text-lead text-inverse-muted">{principle.description}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </div>
    </section>
  );
}
