import { FileUp, type LucideIcon, MessagesSquare, PencilLine } from 'lucide-react';

import { Container } from '@/components/layout/container';
import { SectionHeading } from '@/components/layout/section-heading';
import { Reveal } from '@/components/shared/reveal';
import { INTAKE, type IntakePathIcon } from '@/content/marketing';

const ICONS: Record<IntakePathIcon, LucideIcon> = {
  form: PencilLine,
  upload: FileUp,
  interview: MessagesSquare,
};

export function IntakePaths() {
  return (
    <section aria-labelledby="intake-title" className="py-20 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="intake-title"
            eyebrow={INTAKE.eyebrow}
            title={INTAKE.title}
            description={INTAKE.description}
          />
        </Reveal>

        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {INTAKE.paths.map((path, index) => {
            const Icon = ICONS[path.icon];
            return (
              <Reveal as="li" key={path.name} delay={index * 0.08} className="h-full">
                <div className="group flex h-full flex-col rounded-3xl border border-border bg-card p-7 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-muted transition-colors duration-300 group-hover:bg-brand group-hover:text-brand-foreground">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span aria-hidden="true" className="font-mono text-xs text-muted-foreground tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-8 font-display text-2xl font-semibold tracking-tight">{path.name}</h3>
                  <p className="mt-2.5 flex-1 leading-relaxed text-muted-foreground">{path.description}</p>
                  <p className="mt-7 border-t border-border pt-4 font-mono text-xs tracking-wide text-muted-foreground uppercase">
                    {path.time}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
