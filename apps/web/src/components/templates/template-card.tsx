'use client';

import type { PortfolioContent, Theme } from '@folix/schema';
import { STATIC_UI, type TemplateDefinition } from '@folix/templates';
import { ArrowRight, Eye } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import type { Route } from 'next';
import Link from 'next/link';
import type { PointerEvent } from 'react';

import { ScaledPreview } from '@/components/templates/scaled-preview';
import { buttonVariants } from '@/components/ui/button';
import { getTemplatePreviewRoute, ROUTES } from '@/config/routes';
import { TEMPLATE_PARAM } from '@/lib/template-param';
import { cn } from '@/lib/utils';

type TemplateCardProps = {
  template: TemplateDefinition;
  content: PortfolioContent;
  theme: Theme;
  canCreate: boolean;
  /** Lays the card out in one row, for the odd one in a two-column grid. */
  isWide: boolean;
  /** Briefly outlined, after the mood pad sends someone here. */
  isFound: boolean;
};

/** The id of a card, so the mood pad can bring it into view. */
export function toCardId(templateId: string) {
  return `template-${templateId}`;
}

/**
 * One template. Moving the pointer down the preview looks further down the page, so the
 * whole design can be seen without leaving the gallery.
 */
export function TemplateCard({ template, content, theme, canCreate, isWide, isFound }: TemplateCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const target = useMotionValue(0);
  const progress = useSpring(target, { stiffness: 70, damping: 20, mass: 0.6 });

  function handlePeek(event: PointerEvent<HTMLElement>) {
    if (shouldReduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    // The first and last 15% are a resting zone, so the top and the end are easy to reach.
    const at = (event.clientY - box.top) / box.height;
    target.set(Math.min(1, Math.max(0, (at - 0.15) / 0.7)));
  }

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
          placeholder={<span className="font-display text-5xl">{template.mark}</span>}
        >
          <template.Component content={content} theme={theme} ui={STATIC_UI} />
        </ScaledPreview>
        {/* An overlay, not a wrapper: the preview contains links of its own. */}
        <Link
          href={getTemplatePreviewRoute(template.id) as Route}
          aria-label={`Preview ${template.name}`}
          onPointerMove={handlePeek}
          onPointerLeave={() => target.set(0)}
          className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span
            aria-hidden="true"
            className="absolute top-1/2 right-2.5 h-20 w-1 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/20 opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:hidden"
          >
            <motion.span
              style={{ scaleY: progress }}
              className="block size-full origin-top rounded-full bg-brand"
            />
          </span>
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
        <h3 className={cn('font-display text-2xl font-semibold tracking-tight', isWide && 'lg:text-5xl')}>
          {template.name}
        </h3>
        <p className={cn('mt-1 mb-5 text-muted-foreground', isWide && 'lg:mt-3 lg:text-lg')}>
          {template.description}
        </p>
        <div className={cn('mt-auto flex flex-wrap gap-2', isWide && 'lg:mt-0')}>
          {canCreate ? (
            <Link
              href={`${ROUTES.newPortfolio}?${TEMPLATE_PARAM}=${template.id}` as Route}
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
