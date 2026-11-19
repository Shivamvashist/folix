'use client';

import { ACCENT_IDS, type AccentId, createDemoContent, type TemplateId } from '@folix/schema';
import { ACCENTS, getTemplate, STATIC_UI, TEMPLATE_LIST } from '@folix/templates';
import { ArrowRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Note } from '@/components/shared/marks';
import { buttonVariants } from '@/components/ui/button';
import { getTemplatePreviewRoute, ROUTES } from '@/config/routes';
import { TEMPLATE_PARAM } from '@/lib/template-param';
import { cn } from '@/lib/utils';

type TemplatePreviewProps = {
  templateId: TemplateId;
  fontClassName: string;
  canCreate: boolean;
};

/**
 * One template at full size with demo content, and a bar to switch template or try each
 * accent colour. The page below is the real template, exactly as visitors would see it.
 */
export function TemplatePreview({ templateId, fontClassName, canCreate }: TemplatePreviewProps) {
  const content = useMemo(() => createDemoContent(), []);
  const [accent, setAccent] = useState<AccentId>('lime');
  const template = getTemplate(templateId);

  return (
    <div>
      <div className="sticky top-20 z-30 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-full border border-border bg-background/85 p-1.5 shadow-soft backdrop-blur-xl sm:top-24">
        <nav aria-label="Templates">
          <ul className="flex gap-0.5">
            {TEMPLATE_LIST.map((item) => (
              <li key={item.id}>
                <Link
                  href={getTemplatePreviewRoute(item.id) as Route}
                  aria-current={item.id === templateId ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    item.id === templateId
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-accent',
                  )}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div role="radiogroup" aria-label="Accent colour" className="flex gap-1.5 px-2">
          {ACCENT_IDS.map((accentId) => (
            <button
              key={accentId}
              type="button"
              role="radio"
              aria-checked={accentId === accent}
              aria-label={ACCENTS[accentId].name}
              title={ACCENTS[accentId].name}
              onClick={() => setAccent(accentId)}
              style={{ backgroundColor: ACCENTS[accentId].solid }}
              className={cn(
                'size-7 rounded-full transition-transform outline-none hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/60',
                accentId === accent && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
              )}
            />
          ))}
        </div>

        {canCreate ? (
          <Link
            href={`${ROUTES.newPortfolio}?${TEMPLATE_PARAM}=${template.id}` as Route}
            className={buttonVariants({ variant: 'brand', size: 'sm' })}
          >
            Use {template.name}
            <ArrowRight aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="relative">
        <Note className="absolute -top-2 right-6 z-10 rotate-3">example content</Note>
        <div className={`overflow-hidden rounded-3xl border border-border shadow-lift ${fontClassName}`}>
          <template.Component content={content} theme={{ accent }} ui={STATIC_UI} />
        </div>
      </div>
    </div>
  );
}
