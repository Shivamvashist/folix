'use client';

import { isPremiumTemplate, type PremiumPlace, type TemplateId } from '@folix/schema';

import { usePremium } from '@/components/premium/premium-provider';
import { PremiumTag } from '@/components/premium/premium-tag';
import { cn } from '@/lib/utils';

type TemplateTagProps = { templateId: TemplateId; place: PremiumPlace; className?: string };

/** The tag beside a premium template. Pressing it says what that means. With a pass it is not there. */
export function TemplateTag({ templateId, place, className }: TemplateTagProps) {
  const { isPremium, ask } = usePremium();
  if (isPremium || !isPremiumTemplate(templateId)) return null;
  return (
    <button
      type="button"
      onClick={() => ask({ feature: 'templates', place, templateId })}
      className={cn(
        'relative rounded-md transition-transform outline-none after:absolute after:-inset-2.5 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <PremiumTag />
      <span className="sr-only">: what it means for this template</span>
    </button>
  );
}
