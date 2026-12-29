'use client';

import { DEFAULT_THEME, type PortfolioContent } from '@folix/schema';
import { DEMO_UI, type TemplateDefinition } from '@folix/templates';
import { Check } from 'lucide-react';
import { motion } from 'motion/react';

import { PeekMeter, usePreviewPeek } from '@/components/templates/preview-peek';
import { ScaledPreview } from '@/components/templates/scaled-preview';
import { cn } from '@/lib/utils';

type TemplateTileProps = {
  template: TemplateDefinition;
  content: PortfolioContent;
  isSelected: boolean;
  onSelect: () => void;
  /** Place in its row of tiles, so they arrive one after another. */
  index: number;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
};

/** One template to choose. Moving the pointer down the tile looks further down the page. */
export function TemplateTile({
  template,
  content,
  isSelected,
  onSelect,
  index,
  fontClassName,
}: TemplateTileProps) {
  const { progress, handlers } = usePreviewPeek();

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 160, damping: 22, delay: 0.1 + index * 0.08 }}
      whileHover={{ y: -4 }}
      className={cn(
        'group relative rounded-3xl border-2 bg-card p-3 text-left transition-colors focus-within:ring-3 focus-within:ring-ring/50',
        isSelected ? 'border-foreground' : 'border-border hover:border-input',
      )}
    >
      {/* The radio is an overlay over the whole card: the preview contains links, which a
          button must not. */}
      <button
        type="button"
        role="radio"
        aria-checked={isSelected}
        tabIndex={isSelected ? 0 : -1}
        aria-label={`${template.name}: ${template.description}`}
        onClick={onSelect}
        {...handlers}
        className="absolute inset-0 z-10 scroll-mt-28 scroll-mb-32 rounded-3xl outline-none"
      />
      <div className="relative">
        <ScaledPreview
          fontClassName={fontClassName}
          progress={progress}
          placeholder={<span className="font-display text-5xl">{template.mark}</span>}
        >
          <template.Component content={content} theme={DEFAULT_THEME} ui={DEMO_UI} />
        </ScaledPreview>
        <PeekMeter progress={progress} />
      </div>
      <div className="flex items-start justify-between gap-3 px-2 pt-4 pb-1">
        <div>
          <p className="font-display text-xl font-semibold tracking-tight">{template.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{template.description}</p>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            isSelected ? 'border-foreground bg-foreground text-background' : 'border-input',
          )}
        >
          {isSelected ? <Check className="size-4" strokeWidth={3} /> : null}
        </span>
      </div>
    </motion.div>
  );
}
