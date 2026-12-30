'use client';

import type { TemplateId } from '@folix/schema';
import { DEFAULT_TEMPLATE_ID } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { Shirt } from 'lucide-react';

import { Button } from '@/components/ui/button';

type OffTemplateNoticeProps = {
  /** The template the owner had chosen. */
  templateId: TemplateId;
  /** Goes on with the fallback, as the owner's own choice. */
  onKeep: () => void;
  /** Opens the list of templates. */
  onChoose: () => void;
};

/** Above the page, while the owner's template is switched off: what happened, and what they can do. */
export function OffTemplateNotice({ templateId, onKeep, onChoose }: OffTemplateNoticeProps) {
  const fallback = getTemplate(DEFAULT_TEMPLATE_ID).name;
  return (
    <section
      aria-label="Your template was taken down"
      className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5"
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-foreground"
      >
        <Shirt className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-display text-lg leading-tight font-semibold tracking-tight">
          We took down {getTemplate(templateId).name}, the template you were using
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          It had an issue, so your page wears {fallback} now. Nothing you wrote has changed. Keep {fallback},
          or pick another one.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onKeep}>
          Keep {fallback}
        </Button>
        <Button onClick={onChoose}>Pick another</Button>
      </div>
    </section>
  );
}
