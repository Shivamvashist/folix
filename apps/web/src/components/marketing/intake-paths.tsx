import { CopyPlus, FileUp, type LucideIcon, PencilLine } from 'lucide-react';

import { Container } from '@/components/layout/container';
import { SectionHeading } from '@/components/layout/section-heading';
import { LampGrid } from '@/components/shared/lamp-grid';
import { LampSheet } from '@/components/shared/lamp-sheet';
import { Reveal } from '@/components/shared/reveal';
import { INTAKE, type IntakePathIcon } from '@/content/marketing';

const ICONS: Record<IntakePathIcon, LucideIcon> = {
  form: PencilLine,
  upload: FileUp,
  reuse: CopyPlus,
};

/** Pencilled on the back of each card, seen with the lamp behind it. */
const MARKS: Record<IntakePathIcon, string> = { form: '?', upload: 'CV', reuse: 'x2' };

export function IntakePaths() {
  return (
    <section aria-labelledby="intake-title" className="overflow-x-clip py-20 sm:py-28">
      <Container>
        <Reveal>
          <SectionHeading
            id="intake-title"
            eyebrow={INTAKE.eyebrow}
            title={INTAKE.title}
            description={INTAKE.description}
          />
        </Reveal>

        <LampGrid className="mt-12 grid gap-4 md:grid-cols-3">
          {INTAKE.paths.map((path, index) => {
            const Icon = ICONS[path.icon];
            return (
              <Reveal as="li" key={path.name} delay={index * 0.08} className="h-full">
                <LampSheet
                  mark={MARKS[path.icon]}
                  markClassName="justify-end pt-6 pr-20 text-7xl"
                  className="group flex flex-col"
                >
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
                </LampSheet>
              </Reveal>
            );
          })}
        </LampGrid>
      </Container>
    </section>
  );
}
