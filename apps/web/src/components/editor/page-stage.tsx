'use client';

import { toPublicContent } from '@folix/schema';
import { type MessageLine, STATIC_UI } from '@folix/templates';
import { Suspense, useMemo } from 'react';

import type { PreviewDevice } from '@/components/editor/device-toggle';
import { EDITING_UI } from '@/components/editor/editable-ui';
import { useEditorStore } from '@/components/editor/editor-context';
import { useMessageLine } from '@/components/public/use-message-line';
import { LiveTemplate } from '@/components/templates/live-template';
import { PreviewLoading } from '@/components/templates/preview-loading';
import { cn } from '@/lib/utils';

/** The message box stands in the page while editing, and sends nothing. */
const STILL_LINE: MessageLine = {
  send: () => Promise.resolve({ ok: false }),
  note: 'Visitors write to you here.',
};

type PageStageProps = {
  device: PreviewDevice;
  isEditing: boolean;
  acceptsMessages: boolean;
};

/**
 * The portfolio itself. While it is looked at it is exactly what visitors get: what is hidden is not
 * there, and everything can be played with. While it is edited, its words can be changed in place.
 */
export function PageStage({ device, isEditing, acceptsMessages }: PageStageProps) {
  const { content, templateId, theme } = useEditorStore((state) => state.document);
  const isShowingLocks = useEditorStore((state) => state.isShowingLocks);
  const draftLine = useMessageLine(acceptsMessages ? 'draft' : null);
  const ui = useMemo(
    () =>
      isEditing
        ? { ...EDITING_UI, messages: acceptsMessages ? STILL_LINE : null }
        : { ...STATIC_UI, messages: draftLine },
    [isEditing, acceptsMessages, draftLine],
  );
  const shown = useMemo(() => (isEditing ? content : toPublicContent(content)), [isEditing, content]);

  return (
    <div className={cn(device === 'phone' && 'rounded-[2.5rem] bg-muted px-4 py-8')}>
      <div
        data-show-locks={(isEditing && isShowingLocks) || undefined}
        data-preview-device={device}
        className={cn(
          'overflow-clip border border-border shadow-soft [--page-top:var(--bar)]',
          device === 'phone'
            ? 'mx-auto w-full max-w-[24.375rem] rounded-[2rem] border-4 border-foreground'
            : 'rounded-3xl',
        )}
      >
        <Suspense
          fallback={
            <div className="relative h-[calc(100svh-5.25rem)]">
              <PreviewLoading />
            </div>
          }
        >
          <LiveTemplate templateId={templateId} content={shown} theme={theme} ui={ui} />
        </Suspense>
      </div>
    </div>
  );
}
