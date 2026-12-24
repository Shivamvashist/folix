import { FileText, PenLine, Sparkles } from 'lucide-react';

import { DraggableFloat } from '@/components/shared/draggable-float';
import { HERO, SAMPLE } from '@/content/marketing';

const CARD = 'rounded-2xl border border-border bg-card shadow-lift';

/**
 * A desk of loose cards telling the product story left to right, top to bottom: a vague CV
 * line, the question that fixes it, and the project as it ends up on the page. Each card
 * can be picked up and springs back. Decorative: the sections below say the same in text.
 */
export function HeroDesk() {
  const { project } = SAMPLE;

  return (
    <div className="relative mx-auto h-[33rem] w-full max-w-md sm:h-[35rem] lg:mx-0 lg:max-w-none">
      {/* The vague original */}
      <DraggableFloat className="absolute top-0 left-0 z-10 w-60" rotate={-7} delay={0.5} bobDelay={-1}>
        <div className={`${CARD} p-4`}>
          <p className="flex items-center gap-1.5 font-mono text-[0.65rem] tracking-wide text-muted-foreground">
            <FileText className="size-3.5" />
            {SAMPLE.cvFileName}
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            {SAMPLE.cvLines.map((line) => (
              <li key={line} className="line-through decoration-foreground/60">
                {line}
              </li>
            ))}
          </ul>
        </div>
      </DraggableFloat>

      {/* The question that finds the result */}
      <DraggableFloat
        className="absolute top-14 right-0 z-10 w-64 sm:top-10"
        rotate={5}
        delay={0.62}
        bobDelay={-3}
      >
        <div className={`${CARD} p-4`}>
          <p className="flex items-center gap-2 font-mono text-[0.65rem] tracking-[0.14em] text-muted-foreground uppercase">
            <span className="flex size-6 items-center justify-center rounded-full bg-brand text-brand-foreground">
              <Sparkles className="size-3" />
            </span>
            {SAMPLE.questionLabel}
          </p>
          <p className="mt-3 text-sm font-medium">{SAMPLE.question}</p>
          <p className="mt-2 rounded-xl rounded-tl-sm bg-muted px-3 py-2 text-sm leading-relaxed text-muted-foreground">
            {SAMPLE.answer}
          </p>
        </div>
      </DraggableFloat>

      {/* The page it becomes */}
      <DraggableFloat
        className="absolute top-52 left-1/2 z-20 -ml-40 w-80 sm:top-48 sm:-ml-44 sm:w-[22rem]"
        rotate={-2}
        delay={0.76}
        bobDelay={-2}
      >
        <div className={`${CARD} p-5`}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted-foreground uppercase">
              {project.label}
            </p>
            <span className="rounded-full bg-brand px-2.5 py-1 text-[0.65rem] font-semibold text-brand-foreground">
              {SAMPLE.madeLabel}
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold tracking-tight">{project.title}</p>
          <dl className="mt-4 space-y-3">
            {project.sections.map((section) => (
              <div key={section.label} className="grid grid-cols-[5rem_1fr] gap-3 text-sm">
                <dt className="pt-0.5 font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
                  {section.label}
                </dt>
                <dd className="leading-snug">{section.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </DraggableFloat>

      {/* The live address */}
      <DraggableFloat className="absolute bottom-3 left-2 z-30" rotate={4} delay={0.9} bobDelay={-4}>
        <div className="flex items-center gap-2 rounded-full border border-border bg-card py-2 pr-4 pl-3 font-mono text-xs shadow-lift">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          {SAMPLE.slug}
        </div>
      </DraggableFloat>

      {/* The sticker: nobody else rewrites it */}
      <DraggableFloat className="absolute right-3 bottom-8 z-30" rotate={-10} delay={1} bobDelay={-5}>
        <div className="flex items-center gap-2 rounded-full bg-brand py-2.5 pr-4 pl-3 text-xs font-semibold text-brand-foreground shadow-lift">
          <PenLine className="size-3.5" />
          {SAMPLE.editLabel}
        </div>
      </DraggableFloat>

      <p
        aria-hidden="true"
        className="note absolute -bottom-7 left-1/2 hidden -translate-x-1/2 rotate-2 whitespace-nowrap lg:block"
      >
        {HERO.deskHint}
      </p>
      <p className="sr-only">{SAMPLE.exampleLabel}</p>
    </div>
  );
}
