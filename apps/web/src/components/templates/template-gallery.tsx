'use client';

import { createDemoContent, DEFAULT_THEME } from '@folix/schema';
import { ACCENTS, STATIC_UI, TEMPLATE_LIST } from '@folix/templates';
import { ArrowRight, Eye } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useMemo } from 'react';

import { Reveal } from '@/components/shared/reveal';
import { ScaledPreview } from '@/components/templates/scaled-preview';
import { buttonVariants } from '@/components/ui/button';
import { getTemplatePreviewRoute, ROUTES } from '@/config/routes';
import { TEMPLATE_PARAM } from '@/lib/template-param';
import { cn } from '@/lib/utils';

type TemplateGalleryProps = {
  fontClassName: string;
  /** False when both portfolio slots are used: "Use this template" is then hidden. */
  canCreate: boolean;
};

/** Every template, each shown as a live page filled with the same demo content. */
export function TemplateGallery({ fontClassName, canCreate }: TemplateGalleryProps) {
  const content = useMemo(() => createDemoContent(), []);

  return (
    <ul className="grid gap-6 lg:grid-cols-2">
      {TEMPLATE_LIST.map((template, index) => (
        <Reveal as="li" key={template.id} delay={index * 0.08}>
          <article className="group rounded-[2rem] border border-border bg-card p-3 transition-shadow duration-300 hover:shadow-lift">
            <div className="relative">
              <ScaledPreview
                fontClassName={fontClassName}
                className="transition-transform duration-500 group-hover:scale-[1.01]"
              >
                <template.Component content={content} theme={DEFAULT_THEME} ui={STATIC_UI} />
              </ScaledPreview>
              {/* An overlay, not a wrapper: the preview contains links of its own. */}
              <Link
                href={getTemplatePreviewRoute(template.id) as Route}
                aria-label={`Preview ${template.name}`}
                className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 px-3 pt-5 pb-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-2xl font-semibold tracking-tight">{template.name}</h2>
                  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[0.65rem] tracking-wider text-muted-foreground uppercase">
                    {template.tone}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">{template.description}</p>
                <ul aria-label="Accent colours" className="mt-3 flex gap-1.5">
                  {Object.values(ACCENTS).map((accent) => (
                    <li
                      key={accent.name}
                      title={accent.name}
                      style={{ backgroundColor: accent.solid }}
                      className="size-4 rounded-full ring-1 ring-border"
                    >
                      <span className="sr-only">{accent.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-2">
                <Link
                  href={getTemplatePreviewRoute(template.id) as Route}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  <Eye aria-hidden="true" />
                  Preview
                </Link>
                {canCreate ? (
                  <Link
                    href={`${ROUTES.newPortfolio}?${TEMPLATE_PARAM}=${template.id}` as Route}
                    className={cn(buttonVariants({ size: 'sm' }))}
                  >
                    Use this template
                    <ArrowRight aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>
          </article>
        </Reveal>
      ))}
    </ul>
  );
}
