'use client';

import {
  type AccentId,
  type AvatarId,
  createDemoContent,
  DEMO_AVATAR_ID,
  type HeadingFontId,
  type TemplateId,
} from '@folix/schema';
import { getTemplate, STATIC_UI, TEMPLATE_COLLECTIONS } from '@folix/templates';
import { ArrowRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Note } from '@/components/shared/marks';
import { AccentDots } from '@/components/templates/accent-dots';
import { AvatarCycle } from '@/components/templates/avatar-cycle';
import { FontCycle } from '@/components/templates/font-cycle';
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
 * accent colour and font. The page below is the real template, exactly as visitors would see it.
 */
export function TemplatePreview({ templateId, fontClassName, canCreate }: TemplatePreviewProps) {
  const content = useMemo(() => createDemoContent(), []);
  const [accent, setAccent] = useState<AccentId>('lime');
  const [font, setFont] = useState<HeadingFontId | undefined>();
  const [avatar, setAvatar] = useState<AvatarId>(DEMO_AVATAR_ID);
  const template = getTemplate(templateId);
  const namesRef = useRef<HTMLElement>(null);

  // The list of names scrolls sideways: start with the current one in view.
  useEffect(() => {
    const names = namesRef.current;
    const current = names?.querySelector<HTMLElement>('[aria-current="page"]');
    if (names && current)
      names.scrollLeft = current.offsetLeft - names.clientWidth / 2 + current.offsetWidth / 2;
  }, [templateId]);

  const theme = { accent, avatar, ...(font ? { fonts: { heading: font } } : {}) };

  return (
    <div className={fontClassName}>
      <div className="z-30 mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-3xl border border-border bg-background/85 p-1.5 shadow-soft backdrop-blur-xl sm:sticky sm:top-24">
        <nav
          ref={namesRef}
          aria-label="Templates"
          className="relative min-w-0 basis-full [scrollbar-width:none] overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(90deg,transparent,black_1rem,black_calc(100%-1.5rem),transparent)] xl:grow xl:basis-0"
        >
          <ul className="flex w-max gap-0.5 p-0.5">
            {TEMPLATE_COLLECTIONS.flatMap((collection) => collection.templates).map((item) => (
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

        <div className="flex flex-wrap items-center gap-1">
          <AccentDots value={accent} onChange={setAccent} />
          <FontCycle value={font} onChange={setFont} />
          {templateId === 'cameo' ? <AvatarCycle value={avatar} onChange={setAvatar} /> : null}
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
        {/* `--page-top`: the app header, and from `sm` up the bar above, which needs two rows below `xl`. */}
        <div className="overflow-clip rounded-3xl border border-border shadow-lift [--page-top:4.75rem] sm:[--page-top:12.5rem] xl:[--page-top:9.75rem]">
          <template.Component content={content} theme={theme} ui={STATIC_UI} />
        </div>
      </div>
    </div>
  );
}
