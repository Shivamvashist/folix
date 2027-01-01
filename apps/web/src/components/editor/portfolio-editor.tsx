'use client';

import type { ReportReason } from '@folix/db';
import { DEFAULT_TEMPLATE_ID, isPremiumTemplate, type TemplateId } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { OwnAddressProvider, type OwnAddressStart } from '@/components/address/own-address-context';
import { EditorStoreContext } from '@/components/editor/editor-context';
import { EditorDock } from '@/components/editor/editor-dock';
import { EDITOR_GRID } from '@/components/editor/editor-grid';
import { EditorNotice } from '@/components/editor/editor-notice';
import { EditorSidebar, type EditorTab } from '@/components/editor/editor-sidebar';
import type { PreviewDevice } from '@/components/editor/device-toggle';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { LiveAnnouncer } from '@/components/editor/live-note';
import { OffTemplateNotice } from '@/components/editor/off-template-notice';
import { PageStage } from '@/components/editor/page-stage';
import { PanelCover } from '@/components/editor/panel-cover';
import { PreviewDialog } from '@/components/editor/preview-dialog';
import { ViewBar } from '@/components/editor/view-bar';
import { LaunchScreen } from '@/components/launch/launch-screen';
import { usePremium } from '@/components/premium/premium-provider';
import { useTemplates } from '@/components/templates/templates-context';
import { IS_PREMIUM_ON, isComingSoon } from '@/config/premium';
import { getPortfolioEditorRoute } from '@/config/routes';
import { type SaveFailure, useAutosave } from '@/hooks/use-autosave';
import { useEditorMode } from '@/hooks/use-editor-mode';
import { useLivePage } from '@/hooks/use-live-page';
import { useUndoKeys } from '@/hooks/use-undo-keys';
import type { ActionErrorCode } from '@/lib/action-result';
import { cn } from '@/lib/utils';
import type { PublishResult } from '@/server/portfolio/publish-portfolio.action';
import { saveDraftAction } from '@/server/portfolio/save-draft.action';
import { createEditorStore, type EditorDocument } from '@/stores/editor-store';

type EditorPortfolio = EditorDocument & {
  id: string;
  slug: string | null;
  /** What its address starts from while it is typed: the one it has, or a free one made from the name. */
  suggestedSlug: string;
  isPublished: boolean;
  /** The live page is the same as the draft. */
  isUpToDate: boolean;
  /** What the public page wears as this opens. Null while there is none. */
  liveTemplateId: TemplateId | null;
  isSearchHidden: boolean;
  /** Without "Made with Folix". Counts only with a pass. */
  hidesBadge: boolean;
  acceptsMessages: boolean;
  /** Edits to the live page go live by themselves. */
  autoPublishes: boolean;
  /** Address changes the owner has left in the current window. */
  slugChangesLeft: number;
  /** Another page of this owner is taken down, so nothing can be published. */
  isPublishingBlocked: boolean;
  /** Set while an admin has the page taken down. */
  takedown: { reason: ReportReason | null; contactEmail: string | null } | null;
  /** The template the owner chose, while an admin has it switched off. The page wears another. */
  offTemplate: TemplateId | null;
  /** Its addresses beside the free one. */
  ownAddress: OwnAddressStart;
  updatedAt: string;
};

/** The failures that need more than another try. */
const SAVE_REASONS: Partial<Record<ActionErrorCode, SaveFailure['reason']>> = {
  conflict: 'conflict',
  unauthenticated: 'signedOut',
};

type PortfolioEditorProps = {
  portfolio: EditorPortfolio;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
  /** It has just been made: the screen that gives it an address comes first. */
  isLaunch?: boolean;
};

/**
 * One portfolio, for its owner. It opens as visitors see it, and can be played with. Pressing the panel
 * beside it makes the same page editable, in place and through the settings. Both read one store, so a
 * change in either shows in both at once. Everything autosaves as a draft.
 */
export function PortfolioEditor({ portfolio, fontClassName, isLaunch = false }: PortfolioEditorProps) {
  // One store per open editor, made once from the server's data.
  const [store] = useState(() =>
    createEditorStore(
      { content: portfolio.content, templateId: portfolio.templateId, theme: portfolio.theme },
      { slug: portfolio.isPublished ? portfolio.slug : null, isUpToDate: portfolio.isUpToDate },
    ),
  );
  const document = useStore(store, (state) => state.document);
  const baseUpdatedAt = useRef(portfolio.updatedAt);
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [isPanelOpen, setPanelOpen] = useState(true);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [acceptsMessages, setAcceptsMessages] = useState(portfolio.acceptsMessages);
  const [autoPublishes, setAutoPublishes] = useState(portfolio.autoPublishes);

  const [offTemplate, setOffTemplate] = useState(portfolio.offTemplate);
  const [isChoosingTemplate, setIsChoosingTemplate] = useState(false);
  // A page that was taken down opens on the reason, not on colours.
  const [tab, setTab] = useState<EditorTab>(portfolio.takedown ? 'publish' : 'design');
  const { setOff } = useTemplates();

  const saveMutation = useMutation({
    mutationKey: ['portfolio', portfolio.id, 'save-draft'],
    mutationFn: (value: EditorDocument) =>
      saveDraftAction({ portfolioId: portfolio.id, baseUpdatedAt: baseUpdatedAt.current, ...value }),
  });

  const { mutateAsync } = saveMutation;
  const save = useCallback(
    async (value: EditorDocument) => {
      const result = await mutateAsync(value);
      if (result.ok) {
        baseUpdatedAt.current = result.data.updatedAt;
        const { offTemplates } = result.data;
        setOff(offTemplates);
        const { document: current, dropTemplates } = store.getState();
        if (offTemplates.includes(current.templateId)) setOffTemplate(current.templateId);
        dropTemplates(offTemplates);
        return { ok: true as const };
      }
      return {
        ok: false as const,
        reason: SAVE_REASONS[result.error.code] ?? ('error' as const),
        message: result.error.message,
      };
    },
    [mutateAsync, setOff, store],
  );

  const autosave = useAutosave({ value: document, save });
  const { flush } = autosave;
  // Publishing names the version it means, so a newer one from another tab never goes live unseen.
  const flushToVersion = useCallback(async () => ((await flush()) ? baseUpdatedAt.current : null), [flush]);
  const mode = useEditorMode({ isEditingFirst: portfolio.takedown !== null });
  const { isEditing } = mode;
  const chooseTemplate = () => {
    setTab('design');
    setIsChoosingTemplate(true);
    mode.setIsEditing(true);
  };
  const { isPremium, ask } = usePremium();
  const { templateId } = document;
  // A page that is live in a template that is coming soon goes on as before.
  const isBlockedSoon = isComingSoon(templateId, isPremium) && templateId !== portfolio.liveTemplateId;
  const askForPass = isBlockedSoon
    ? chooseTemplate
    : IS_PREMIUM_ON && isPremiumTemplate(templateId) && !isPremium
      ? () =>
          ask({
            feature: 'templates',
            place: 'publish',
            templateId,
            instead: { label: 'Pick a free template', onChoose: chooseTemplate },
          })
      : null;
  const livePage = useLivePage({
    portfolioId: portfolio.id,
    store,
    autoPublishes,
    canSave: autosave.state === 'saved' || autosave.state === 'unsaved' || autosave.state === 'saving',
    isPublishingBlocked: portfolio.isPublishingBlocked,
    onNeedsPass: askForPass,
    onFlush: flushToVersion,
  });

  useUndoKeys(store, isEditing);

  // A page without an address gets it on a screen of its own.
  const [isLaunching, setIsLaunching] = useState(isLaunch);
  const [isStageOn, setIsStageOn] = useState(!isLaunch);
  const [launched, setLaunched] = useState<PublishResult | null>(null);
  const canLaunch = livePage === null && !portfolio.isPublishingBlocked && portfolio.takedown === null;
  const showStage = () => {
    setIsStageOn(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <EditorStoreContext value={store}>
      <OwnAddressProvider portfolioId={portfolio.id} start={portfolio.ownAddress}>
        {isStageOn ? (
          // The font class covers the panel too: its font picker shows each font in its own letters.
          <div className={cn(EDITOR_GRID, !isPanelOpen && 'lg:grid-cols-1 2xl:grid-cols-1', fontClassName)}>
            {/* The room at the end is for what lies over the bottom of a narrow screen. */}
            <div className="min-w-0 max-lg:pb-[calc(6rem+env(safe-area-inset-bottom))]">
              <EditorToolbar
                isEditing={isEditing}
                onEditingChange={mode.setIsEditing}
                device={device}
                onDeviceChange={setDevice}
                isPanelOpen={isPanelOpen}
                onPanelToggle={() => setPanelOpen((open) => !open)}
                saveState={autosave.state}
                livePage={livePage}
                onPreview={() => setIsPreviewing(true)}
              />
              {offTemplate && document.templateId === DEFAULT_TEMPLATE_ID ? (
                <OffTemplateNotice
                  templateId={offTemplate}
                  onKeep={() => {
                    setOffTemplate(null);
                    store.getState().touch();
                  }}
                  onChoose={chooseTemplate}
                />
              ) : null}
              <PageStage device={device} isEditing={isEditing} acceptsMessages={acceptsMessages} />
            </div>

            <EditorDock dock={mode.dock} isEditing={isEditing} className={cn(!isPanelOpen && 'lg:hidden')}>
              <EditorSidebar
                // Its address field starts from the address the page has just been given.
                key={launched?.slug}
                dock={mode.dock}
                isEditing={isEditing}
                tab={tab}
                onTabChange={setTab}
                isChoosingTemplate={isChoosingTemplate}
                onChoosingTemplateChange={setIsChoosingTemplate}
                onDone={() => mode.setIsEditing(false)}
                portfolioId={portfolio.id}
                initialSlug={launched?.slug ?? portfolio.slug}
                suggestedSlug={launched?.slug ?? portfolio.suggestedSlug}
                livePage={livePage}
                autoPublishes={autoPublishes}
                onAutoPublishesChange={setAutoPublishes}
                isInitiallySearchHidden={portfolio.isSearchHidden}
                initialHidesBadge={portfolio.hidesBadge}
                onNeedsPass={askForPass}
                acceptsMessages={acceptsMessages}
                onAcceptsMessagesChange={setAcceptsMessages}
                initialChangesLeft={launched?.changesLeft ?? portfolio.slugChangesLeft}
                isPublishingBlocked={portfolio.isPublishingBlocked}
                takedown={portfolio.takedown}
                saveState={autosave.state}
                onFlush={flushToVersion}
                onPreview={() => setIsPreviewing(true)}
              />
              <PanelCover
                isEditing={isEditing}
                livePage={livePage}
                onEdit={() => mode.setIsEditing(true)}
                onPublish={canLaunch ? () => setIsLaunching(true) : null}
              />
            </EditorDock>
            <ViewBar
              isEditing={isEditing}
              livePage={livePage}
              onEdit={() => mode.setIsEditing(true)}
              onPublish={canLaunch ? () => setIsLaunching(true) : null}
            />
          </div>
        ) : null}
        {isLaunching ? (
          <LaunchScreen
            portfolioId={portfolio.id}
            suggestedSlug={portfolio.suggestedSlug}
            fontClassName={fontClassName}
            onFlush={flushToVersion}
            onPublished={(result, sent) => {
              store.getState().setLive(result.slug, sent);
              setLaunched(result);
            }}
            onCovered={showStage}
            onDone={() => {
              showStage();
              setIsLaunching(false);
              // The address of the launch would ask for it again after a reload.
              window.history.replaceState(null, '', getPortfolioEditorRoute(portfolio.id));
            }}
          />
        ) : null}
        <LiveAnnouncer page={livePage} />
        <EditorNotice
          saveState={autosave.state}
          saveMessage={autosave.message}
          onRetry={() => void flush()}
        />
        {isPreviewing ? (
          <PreviewDialog
            portfolioId={portfolio.id}
            onFlush={autosave.flush}
            onClose={() => setIsPreviewing(false)}
          />
        ) : null}
      </OwnAddressProvider>
    </EditorStoreContext>
  );
}
