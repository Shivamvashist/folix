import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { type FeatureId, SAMPLE } from '@/content/marketing';
import { cn } from '@/lib/utils';

/** A small illustration for each feature card. Decorative, built from markup with example content. */

const PILL = 'rounded-full border border-border px-3 py-1.5 font-mono text-xs';

function CaseStudyVisual() {
  return (
    <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1.2fr]">
      <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground line-through">
        {SAMPLE.cvLines[0]}
      </p>
      <ArrowRight className="mx-auto size-4 rotate-90 text-muted-foreground sm:rotate-0" />
      <p className="rounded-2xl bg-brand px-4 py-3 text-sm font-medium text-brand-foreground">
        {SAMPLE.project.sections[2].text}
      </p>
    </div>
  );
}

function AudiencesVisual() {
  return (
    <div className="space-y-2">
      <p className={cn(PILL, 'w-fit bg-card')}>{SAMPLE.slug}</p>
      <p className={cn(PILL, 'ml-6 w-fit bg-card')}>{SAMPLE.slug}-freelance</p>
    </div>
  );
}

function TemplatesVisual() {
  return (
    <div className="flex gap-2">
      {['bg-foreground', 'bg-brand', 'bg-muted-foreground/40'].map((tone, index) => (
        <div
          key={tone}
          className={cn(
            'flex h-20 flex-1 flex-col gap-1.5 rounded-xl border border-border bg-card p-2.5',
            index === 1 && 'ring-2 ring-foreground',
          )}
        >
          <span className={cn('h-2 w-2/3 rounded-full', tone)} />
          <span className="h-1.5 w-full rounded-full bg-muted" />
          <span className="h-1.5 w-4/5 rounded-full bg-muted" />
        </div>
      ))}
    </div>
  );
}

function RewriteVisual() {
  return (
    <div className="flex flex-wrap gap-2">
      <span className={cn(PILL, 'border-transparent bg-foreground font-sans text-background')}>Shorter</span>
      <span className={cn(PILL, 'font-sans')}>More formal</span>
      <span className={cn(PILL, 'font-sans')}>More technical</span>
    </div>
  );
}

function ShareVisual() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex h-16 items-end bg-foreground p-3">
        <span className="font-display text-sm font-semibold text-background">{SAMPLE.name}</span>
      </div>
      <p className="px-3 py-2 font-mono text-[0.65rem] text-muted-foreground">{SAMPLE.slug}</p>
    </div>
  );
}

/** Bar heights as Tailwind classes: an illustration of a chart, not real data. */
const BARS = ['h-6', 'h-10', 'h-8', 'h-14', 'h-11', 'h-16', 'h-12', 'h-20', 'h-14', 'h-[4.5rem]'];

function AnalyticsVisual() {
  return (
    <div className="flex h-20 items-end gap-1.5">
      {BARS.map((height, index) => (
        <span
          key={index}
          className={cn(
            'flex-1 rounded-t-md',
            height,
            index === BARS.length - 3 ? 'bg-brand' : 'bg-muted-foreground/25',
          )}
        />
      ))}
    </div>
  );
}

export const FEATURE_VISUALS: Record<FeatureId, () => ReactNode> = {
  caseStudy: CaseStudyVisual,
  audiences: AudiencesVisual,
  templates: TemplatesVisual,
  rewrite: RewriteVisual,
  share: ShareVisual,
  analytics: AnalyticsVisual,
};
