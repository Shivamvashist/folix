'use client';

import { getTemplate, TEMPLATE_LIST } from '@folix/templates';
import { type FormEvent, useEffect, useState } from 'react';

import { PreviewButton } from '@/components/editor/preview-button';
import { PublishButton, type PublishStage } from '@/components/editor/publish-button';
import { SwitchTemplateButton } from '@/components/editor/switch-template-button';
import { Specimen } from '@/components/lab/specimen';

const EDITOR = 'apps/web/src/components/editor';

/** What follows each stage of the pretend publish, and after how long. */
const NEXT: Partial<Record<PublishStage, { stage: PublishStage; after: number }>> = {
  saving: { stage: 'publishing', after: 900 },
  publishing: { stage: 'done', after: 1500 },
  done: { stage: 'idle', after: 2600 },
};

/** The editor's own small pieces. Nothing here is published or saved. */
export function EditorBench() {
  const [stage, setStage] = useState<PublishStage>('idle');
  const [isUpToDate, setIsUpToDate] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [templateId, setTemplateId] = useState('folio');

  useEffect(() => {
    const next = NEXT[stage];
    if (!next) return;
    const timer = setTimeout(() => {
      setStage(next.stage);
      if (next.stage === 'done') setIsUpToDate(true);
    }, next.after);
    return () => clearTimeout(timer);
  }, [stage]);

  function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stage === 'idle' && !isUpToDate) setStage('saving');
  }

  function dealNext() {
    const at = TEMPLATE_LIST.findIndex((template) => template.id === templateId);
    setTemplateId(TEMPLATE_LIST[(at + 1) % TEMPLATE_LIST.length]?.id ?? 'folio');
  }

  return (
    <section aria-labelledby="lab-editor" className="rounded-[2rem] border border-border bg-card p-5 sm:p-10">
      <h2 id="lab-editor" className="font-display text-3xl font-semibold tracking-tight">
        Editor
      </h2>
      <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        <Specimen
          name="Publish key"
          hint="Press it. It stays down once everything is live. Make an edit and it rises."
          file={`${EDITOR}/publish-button.tsx`}
        >
          <form onSubmit={handlePublish} className="w-full space-y-6 text-center">
            <PublishButton
              stage={stage}
              label={isUpToDate ? 'Everything is live' : 'Publish'}
              isUpToDate={isUpToDate}
              isDisabled={false}
            />
            <button
              type="button"
              onClick={() => setIsUpToDate(false)}
              className="rounded-full border border-input px-4 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Make an edit
            </button>
          </form>
        </Specimen>
        <Specimen
          name="Switch template"
          hint="Hover to fan the hand, then deal the next card."
          file={`${EDITOR}/switch-template-button.tsx`}
        >
          <div className="w-full space-y-6 text-center">
            <SwitchTemplateButton
              current={getTemplate(templateId)}
              isOpen={isOpen}
              onToggle={() => setIsOpen((open) => !open)}
              controls="lab-editor"
            />
            <button
              type="button"
              onClick={dealNext}
              className="rounded-full border border-input px-4 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Deal the next
            </button>
          </div>
        </Specimen>
        <Specimen name="Preview" hint="Hover. The eye blinks." file={`${EDITOR}/preview-button.tsx`}>
          <PreviewButton onClick={() => undefined} />
        </Specimen>
      </div>
    </section>
  );
}
