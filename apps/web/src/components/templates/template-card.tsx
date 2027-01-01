'use client';

import type { PortfolioContent, Theme } from '@folix/schema';
import { DEMO_UI, type TemplateDefinition } from '@folix/templates';
import { ArrowRight, Eye } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import { LiveTemplate } from '@/components/templates/live-template';
import { PeekMeter, usePreviewPeek } from '@/components/templates/preview-peek';
import { ScaledPreview } from '@/components/templates/scaled-preview';
import { TemplatePoster } from '@/components/templates/template-poster';
import { usePremium } from '@/components/premium/premium-provider';
import { TemplateTag } from '@/components/premium/template-tag';
import { buttonVariants } from '@/components/ui/button';
import { isComingSoon } from '@/config/premium';
import { getTemplatePreviewRoute, ROUTES } from '@/config/routes';
import { useLinger } from '@/hooks/use-linger';
import { withTemplateParam } from '@/lib/template-param';
import { cn } from '@/lib/utils';

type TemplateCardProps = {
  template: TemplateDefinition;
  content: PortfolioContent;
  theme: Theme;
  /** Whether a name, a colour or a font is being tried on, which a picture cannot show. */
  isTriedOn: boolean;
  canCreate: boolean;
  /** Lays the card out in one row, for the first one of a collection. */
  isWide: boolean;
  /** Briefly outlined, after the mood pad sends someone here. */
  isFound: boolean;
};

/** The id of a card, so the mood pad can bring it into view. */
export function toCardId(templateId: string) {
  return `template-${templateId}`;
}

/**
 * One template. A picture of it, until somebody looks closer: with the pointer on it the real page comes
 * alive, and moving down the preview looks further down that page.
 */
export function TemplateCard({
  template,
  content,
  theme,
  isTriedOn,
  canCreate,
  isWide,
  isFound,
}: TemplateCardProps) {
  const { progress, handlers } = usePreviewPeek();
  const { isOn: isLookedAt, handlers: lookHandlers } = useLinger();
  const isLive = isTriedOn || isLookedAt;
  const { isPremium } = usePremium();
  const canUse = canCreate && !isComingSoon(template.id, isPremium);

  return (
    <article
      id={toCardId(template.id)}
      className={cn(
        'group flex h-full scroll-mt-40 flex-col rounded-[2rem] border bg-card p-3 transition-[box-shadow,border-color] duration-300 hover:shadow-lift',
        isWide && 'lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-stretch lg:gap-4',
        isFound ? 'border-foreground shadow-lift' : 'border-border',
      )}
    >
      <div className="relative">
        <ScaledPreview
          progress={progress}
          start={isLive ? 'wait' : 'off'}
          backdrop={
            <TemplatePoster
              templateId={template.id}
              isWaiting={isLive}
              sizes={isWide ? '(min-width: 64rem) 45rem, 95vw' : '(min-width: 64rem) 34rem, 95vw'}
            />
          }
        >
          <LiveTemplate templateId={template.id} content={content} theme={theme} ui={DEMO_UI} />
        </ScaledPreview>
        {/* An overlay, not a wrapper: the preview contains links of its own. */}
        <Link
          href={getTemplatePreviewRoute(template.id) as Route}
          aria-label={`Preview ${template.name}`}
          {...handlers}
          {...lookHandlers}
          onPointerLeave={() => {
            handlers.onPointerLeave();
            lookHandlers.onPointerLeave();
          }}
          className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <PeekMeter progress={progress} />
        </Link>
      </div>

      <div className={cn('flex grow flex-col px-3 pt-5 pb-3', isWide && 'lg:justify-end lg:pt-3')}>
        {isWide ? (
          <span
            aria-hidden="true"
            className="mb-auto hidden self-end pr-2 font-display text-7xl font-semibold text-muted-foreground/25 transition-colors duration-500 group-hover:text-foreground lg:block"
          >
            {template.mark}
          </span>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className={cn('font-display text-2xl font-semibold tracking-tight', isWide && 'lg:text-5xl')}>
            {template.name}
          </h3>
          <TemplateTag templateId={template.id} place="gallery" />
        </div>
        <p className={cn('mt-1 mb-5 text-muted-foreground', isWide && 'lg:mt-3 lg:text-lg')}>
          {template.description}
        </p>
        <div className={cn('mt-auto flex flex-wrap gap-2', isWide && 'lg:mt-0')}>
          {canUse ? (
            <Link
              href={withTemplateParam(ROUTES.newPortfolio, template.id)}
              className={buttonVariants({ size: 'sm' })}
            >
              Use {template.name}
              <ArrowRight
                aria-hidden="true"
                className="transition-transform group-hover/button:translate-x-0.5"
              />
            </Link>
          ) : null}
          <Link
            href={getTemplatePreviewRoute(template.id) as Route}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <Eye aria-hidden="true" />
            Full preview
          </Link>
        </div>
      </div>
    </article>
  );
}
