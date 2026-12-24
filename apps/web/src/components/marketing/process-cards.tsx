import { Check, CopyPlus, FileUp, PencilLine } from 'lucide-react';
import type { ReactNode } from 'react';

import { type ProcessStepId, SAMPLE } from '@/content/marketing';
import { cn } from '@/lib/utils';

/**
 * One small product mock-up per step, shown on the cards of the scrolling stack.
 * Built from markup with example content, so they stay sharp and follow the theme.
 */

const LABEL = 'font-mono text-[0.65rem] tracking-[0.14em] text-muted-foreground uppercase';
const CHIP = 'rounded-full border border-border px-3 py-1.5 text-xs font-medium';

function IntakeCard() {
  const options = [
    { icon: PencilLine, name: 'Quick form', isSelected: true },
    { icon: FileUp, name: 'CV upload', isSelected: false },
    { icon: CopyPlus, name: 'A portfolio you have', isSelected: false },
  ];
  return (
    <div className="space-y-2.5">
      <p className={LABEL}>How do you want to start?</p>
      {options.map((option) => (
        <div
          key={option.name}
          className={cn(
            'flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium',
            option.isSelected ? 'border-transparent bg-brand text-brand-foreground' : 'border-border',
          )}
        >
          <option.icon className="size-4" />
          {option.name}
          {option.isSelected ? <Check className="ml-auto size-4" /> : null}
        </div>
      ))}
    </div>
  );
}

function GapsCard() {
  return (
    <div>
      <p className={LABEL}>One thing missing</p>
      <p className="mt-3 font-display text-xl font-semibold tracking-tight">{SAMPLE.project.title}</p>
      <p className="mt-3 rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">{SAMPLE.gapQuestion}</p>
      <div className="mt-4 flex gap-2">
        <span className={cn(CHIP, 'border-transparent bg-foreground text-background')}>Answer</span>
        <span className={CHIP}>Skip</span>
      </div>
    </div>
  );
}

/** Three of the ten templates, by the look of their first screen. */
const LOOKS = [
  { name: 'Ink', surface: 'bg-background', line: 'bg-foreground', isSelected: false },
  { name: 'Pond', surface: 'bg-brand', line: 'bg-brand-foreground', isSelected: true },
  { name: 'Nova', surface: 'bg-inverse', line: 'bg-inverse-foreground', isSelected: false },
];

function TemplateCard() {
  return (
    <div>
      <p className={LABEL}>Your page, in each look</p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {LOOKS.map((look) => (
          <div key={look.name}>
            <div
              className={cn(
                'flex aspect-[4/5] flex-col justify-end gap-1.5 rounded-2xl border border-border p-3',
                look.surface,
                look.isSelected && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
              )}
            >
              <span className={cn('h-2 w-4/5 rounded-full', look.line)} />
              <span className={cn('h-1.5 w-full rounded-full opacity-30', look.line)} />
              <span className={cn('h-1.5 w-2/3 rounded-full opacity-30', look.line)} />
            </div>
            <p className="mt-2.5 flex items-center gap-1 text-sm font-medium">
              {look.name}
              {look.isSelected ? <Check className="size-3.5" /> : null}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function EditCard() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className={LABEL}>Result</p>
        <span className="flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-[0.65rem] font-semibold text-brand-foreground">
          <PencilLine className="size-3" />
          {SAMPLE.editLabel}
        </span>
      </div>
      <p className="mt-3 text-lg leading-snug font-medium">
        <span className="highlight text-brand-foreground">Load time down to 1.1s.</span> Drop-off down 20%.
        <span className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-[0.15em] animate-caret bg-brand-text" />
      </p>
      <p className={cn(LABEL, 'mt-6')}>Or change the page</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <span className={CHIP}>Switch template</span>
        <span className={CHIP}>Change font</span>
        <span className={CHIP}>Hide a section</span>
      </div>
    </div>
  );
}

function PublishCard() {
  return (
    <div>
      <p className={LABEL}>Claim your address</p>
      <div className="mt-3 flex items-center gap-2 rounded-2xl border border-border px-4 py-3.5 font-mono text-sm">
        {SAMPLE.slug}
        <span className="ml-auto flex items-center gap-1.5 font-sans text-xs font-medium text-success">
          <Check className="size-3.5" />
          Available
        </span>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background">
          Publish
        </span>
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-2 rounded-full bg-success" />
          {SAMPLE.liveLabel}
        </span>
      </div>
    </div>
  );
}

export const PROCESS_CARDS: Record<ProcessStepId, () => ReactNode> = {
  intake: IntakeCard,
  gaps: GapsCard,
  template: TemplateCard,
  edit: EditCard,
  publish: PublishCard,
};
