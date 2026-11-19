import { Check, FileUp, Lock, MessagesSquare, PencilLine } from 'lucide-react';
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
    { icon: PencilLine, name: 'Quick form', isSelected: false },
    { icon: FileUp, name: 'CV upload', isSelected: false },
    { icon: MessagesSquare, name: 'AI interview', isSelected: true },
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
      <p className={LABEL}>1 gap found</p>
      <p className="mt-3 font-display text-xl font-semibold tracking-tight">{SAMPLE.project.title}</p>
      <p className="mt-3 rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">{SAMPLE.gapQuestion}</p>
      <div className="mt-4 flex gap-2">
        <span className={cn(CHIP, 'border-transparent bg-foreground text-background')}>Answer</span>
        <span className={CHIP}>Skip for now</span>
      </div>
    </div>
  );
}

function GenerateCard() {
  return (
    <div>
      <p className={LABEL}>Writing your portfolio</p>
      <p className="mt-3 font-display text-2xl leading-tight font-semibold tracking-tight">
        {SAMPLE.headline}
        <span className="ml-0.5 inline-block h-[0.9em] w-[3px] translate-y-[0.1em] animate-caret bg-brand-text" />
      </p>
      <div className="mt-5 space-y-2.5">
        <div className="h-2.5 w-full rounded-full bg-muted" />
        <div className="h-2.5 w-11/12 rounded-full bg-muted" />
        <div className="h-2.5 w-2/3 rounded-full bg-muted" />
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
          <Lock className="size-3" />
          {SAMPLE.lockLabel}
        </span>
      </div>
      <p className="mt-3 text-lg leading-snug font-medium">
        <span className="highlight text-brand-foreground">Load time down to 1.1s.</span> Drop-off down 20%.
      </p>
      <p className={cn(LABEL, 'mt-6')}>Rewrite this section</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <span className={CHIP}>Shorter</span>
        <span className={CHIP}>More formal</span>
        <span className={CHIP}>More technical</span>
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
  generate: GenerateCard,
  edit: EditCard,
  publish: PublishCard,
};
