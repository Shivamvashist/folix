'use client';

import {
  type AccentId,
  type AvatarId,
  createDemoContent,
  type HeadingFontId,
  type TemplateId,
} from '@folix/schema';
import { DEMO_UI, getTemplate } from '@folix/templates';
import { ArrowRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { Suspense, useMemo, useState } from 'react';

import { usePremium } from '@/components/premium/premium-provider';
import { TemplateTag } from '@/components/premium/template-tag';
import { Note } from '@/components/shared/marks';
import { ScrollRow } from '@/components/shared/scroll-row';
import { AccentDots } from '@/components/templates/accent-dots';
import { AvatarCycle } from '@/components/templates/avatar-cycle';
import { DEMO_THEME } from '@/components/templates/demo-theme';
import { FontCycle } from '@/components/templates/font-cycle';
import { LiveTemplate } from '@/components/templates/live-template';
import { PreviewLoading } from '@/components/templates/preview-loading';
import { useTemplates } from '@/components/templates/templates-context';
import { buttonVariants } from '@/components/ui/button';
import { isComingSoon } from '@/config/premium';
import { getTemplatePreviewRoute, ROUTES } from '@/config/routes';
import { withTemplateParam } from '@/lib/template-param';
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
  const [accent, setAccent] = useState<AccentId>(DEMO_THEME.accent);
  const [font, setFont] = useState<HeadingFontId | undefined>();
  const [avatar, setAvatar] = useState<AvatarId>(DEMO_THEME.avatar);
  const template = getTemplate(templateId);
  const { collections } = useTemplates();
  const { isPremium } = usePremium();
  const canUse = canCreate && !isComingSoon(templateId, isPremium);

  const theme = { accent, avatar, ...(font ? { fonts: { heading: font } } : {}) };

  return (
    <div className={fontClassName}>
      <div className="z-30 mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-3xl border border-border bg-background/85 p-1.5 shadow-soft backdrop-blur-xl sm:sticky sm:top-[calc(var(--bar)+0.75rem)]">
        <nav aria-label="Templates" className="min-w-0 basis-full xl:grow xl:basis-0">
          <ScrollRow label="templates" current={templateId}>
            <ul className="flex w-max gap-0.5 p-0.5">
              {collections
                .flatMap((collection) => collection.templates)
                .map((item) => (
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
          </ScrollRow>
        </nav>

        <div className="flex flex-wrap items-center gap-1">
          <AccentDots value={accent} onChange={setAccent} />
          <FontCycle value={font} onChange={setFont} />
          {templateId === 'cameo' ? <AvatarCycle value={avatar} onChange={setAvatar} /> : null}
        </div>

        <TemplateTag templateId={templateId} place="template" className="ml-2" />
        <Note className="hidden px-2 md:block">example content</Note>
        {canUse ? (
          <Link
            href={withTemplateParam(ROUTES.newPortfolio, template.id)}
            className={buttonVariants({ variant: 'brand', size: 'sm' })}
          >
            Use {template.name}
            <ArrowRight aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="relative">
        {/* `--page-top`: the app's top bar, and from `sm` up the bar above, which needs two rows below `xl`. */}
        <div className="overflow-clip rounded-3xl border border-border shadow-lift [--page-top:var(--bar)] sm:[--page-top:calc(var(--bar)+7.75rem)] xl:[--page-top:calc(var(--bar)+5rem)]">
          <Suspense
            fallback={
              <div className="relative h-[calc(100svh-var(--page-top))] min-h-96">
                <PreviewLoading mark={template.mark} />
              </div>
            }
          >
            <LiveTemplate templateId={templateId} content={content} theme={theme} ui={DEMO_UI} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
