'use client';

import { DEFAULT_THEME, type PortfolioContent } from '@folix/schema';
import { DEMO_UI, type TemplateDefinition } from '@folix/templates';
import { Check } from 'lucide-react';

import { LiveTemplate } from '@/components/templates/live-template';
import { PeekMeter, usePreviewPeek } from '@/components/templates/preview-peek';
import { ScaledPreview } from '@/components/templates/scaled-preview';
import { TemplatePoster } from '@/components/templates/template-poster';
import { cn } from '@/lib/utils';

type TemplateTileProps = {
  template: TemplateDefinition;
  content: PortfolioContent;
  isSelected: boolean;
  onSelect: () => void;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
};

/** One template to choose. Moving the pointer down the tile looks further down the page. */
export function TemplateTile({ template, content, isSelected, onSelect, fontClassName }: TemplateTileProps) {
  const { progress, handlers } = usePreviewPeek();

  return (
    <div
      className={cn(
        'group relative rounded-3xl border-2 bg-card p-3 text-left transition-[border-color,translate] duration-300 focus-within:ring-3 focus-within:ring-ring/50 hover:-translate-y-1',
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
          backdrop={<TemplatePoster templateId={template.id} sizes="100vw" isBlurred isWaiting />}
        >
          <LiveTemplate templateId={template.id} content={content} theme={DEFAULT_THEME} ui={DEMO_UI} />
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
    </div>
  );
}
