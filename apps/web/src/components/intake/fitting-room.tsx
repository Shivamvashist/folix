'use client';

import { DEFAULT_THEME, type PortfolioContent, type TemplateId } from '@folix/schema';
import { DEMO_UI, getTemplate } from '@folix/templates';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Ref } from 'react';

import { LiveTemplate } from '@/components/templates/live-template';
import { PeekMeter, usePreviewPeek } from '@/components/templates/preview-peek';
import { ScaledPreview } from '@/components/templates/scaled-preview';
import { TemplatePoster } from '@/components/templates/template-poster';
import { useTemplates } from '@/components/templates/templates-context';
import { Button } from '@/components/ui/button';

type FittingRoomProps = {
  ref?: Ref<HTMLElement>;
  content: PortfolioContent;
  value: TemplateId | null;
  onChange: (templateId: TemplateId) => void;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
};

/** The person's own page, large, in the look that is picked. The arrows try on the next one. */
export function FittingRoom({ ref, content, value, onChange, fontClassName }: FittingRoomProps) {
  const { progress, handlers } = usePreviewPeek();
  const template = value ? getTemplate(value) : null;
  const order = useTemplates().collections.flatMap(({ templates }) => templates.map(({ id }) => id));
  const at = value ? order.indexOf(value) : -1;

  function step(by: 1 | -1) {
    // From nothing, back is the last one and on is the first.
    const from = at === -1 && by === -1 ? 0 : at;
    const next = order[(from + by + order.length) % order.length];
    if (next) onChange(next);
  }

  return (
    <section ref={ref} aria-label="Your page">
      <div
        {...handlers}
        className="group relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-card shadow-soft sm:aspect-[16/9]"
      >
        <AnimatePresence initial={false}>
          {template ? (
            <motion.div
              key={template.id}
              className="absolute inset-0"
              // Every new look is a sheet laid on top of the one before.
              initial={{ y: '104%', rotate: 3 }}
              animate={{ y: 0, rotate: 0 }}
              exit={{ opacity: 0.99, transition: { duration: 0.5 } }}
              transition={{ type: 'spring', stiffness: 170, damping: 24 }}
            >
              <ScaledPreview
                fontClassName={fontClassName}
                progress={progress}
                start="now"
                backdrop={<TemplatePoster templateId={template.id} sizes="100vw" isBlurred isWaiting />}
                className="aspect-auto size-full rounded-none border-0 bg-card"
              >
                <LiveTemplate templateId={template.id} content={content} theme={DEFAULT_THEME} ui={DEMO_UI} />
              </ScaledPreview>
            </motion.div>
          ) : (
            <motion.p
              key="empty"
              exit={{ opacity: 0 }}
              className="absolute inset-0 grid place-items-center px-8 text-center text-muted-foreground"
            >
              <span className="note max-w-xs -rotate-2 text-3xl! leading-tight!">
                pick a taste, and your page shows up here
              </span>
            </motion.p>
          )}
        </AnimatePresence>
        {template ? <PeekMeter progress={progress} /> : null}
      </div>

      <div className="mt-4 flex min-h-11 items-center justify-between gap-4 px-1">
        <p aria-live="polite" className="min-w-0">
          {template ? (
            <>
              <span className="font-display text-xl font-semibold tracking-tight">{template.name}</span>{' '}
              <span className="text-sm text-muted-foreground max-sm:block">{template.description}</span>
            </>
          ) : null}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="outline" size="icon" aria-label="Previous look" onClick={() => step(-1)}>
            <ArrowLeft aria-hidden="true" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Next look" onClick={() => step(1)}>
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
