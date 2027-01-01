'use client';

import type { PortfolioContent, TemplateId } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { TASTE_ANSWER_MS } from '@folix/templates/tastes';
import { useEffect, useRef } from 'react';

import { Building } from '@/components/intake/building';
import { FittingRoom } from '@/components/intake/fitting-room';
import { TasteChoice } from '@/components/intake/taste-choice';
import { TemplateActionBar } from '@/components/intake/template-action-bar';
import { TemplateChoice } from '@/components/intake/template-choice';
import { getTasteTiles } from '@/components/tastes/taste-grid';
import { useTemplates } from '@/components/templates/templates-context';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';

type TemplateStepProps = {
  /** The page to be built, shown in every template. */
  content: PortfolioContent;
  /** Null until the person picks one: nothing is chosen for them. */
  value: TemplateId | null;
  onChange: (templateId: TemplateId) => void;
  /** Class that loads the template fonts, from the server. */
  fontClassName: string;
  isCreating: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onCreate: (templateId: TemplateId) => void;
};

/**
 * The last step of every intake path. Pick a taste, see your own page in it, build. Every template is
 * further down for who wants to compare them.
 */
export function TemplateStep({
  content,
  value: picked,
  onChange,
  fontClassName,
  isCreating,
  errorMessage,
  onBack,
  onCreate,
}: TemplateStepProps) {
  const { list, isOff } = useTemplates();
  // Picked in the gallery or on an earlier visit, and switched off since.
  const value = picked && !isOff(picked) ? picked : null;
  // One taste is not a choice. Then the list comes first: it shows their page in every look too.
  const hasTastes = getTasteTiles(isOff).tiles.length > 1;
  const room = useRef<HTMLElement>(null);
  const answering = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isStill = useMediaQuery(REDUCED_MOTION);

  // The step before can be long, and its scroll position would land people halfway down the list.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => clearTimeout(answering.current);
  }, []);

  function pickTaste(templateId: TemplateId) {
    onChange(templateId);
    clearTimeout(answering.current);
    // The tile answers first. Then the page it stands for comes into view.
    answering.current = setTimeout(
      () => room.current?.scrollIntoView({ behavior: isStill ? 'instant' : 'smooth', block: 'start' }),
      isStill ? 0 : TASTE_ANSWER_MS * 0.7,
    );
  }

  return (
    <div>
      {/* Once it is building, nothing here can be changed any more. */}
      <div inert={isCreating}>
        {hasTastes ? (
          <>
            <TasteChoice value={value} onPick={pickTaste} />
            <div className="mt-10">
              <FittingRoom
                ref={room}
                content={content}
                value={value}
                onChange={onChange}
                fontClassName={fontClassName}
              />
            </div>
            <h2 className="mt-16 mb-8 font-display text-3xl font-semibold tracking-tight">
              Or look at all {list.length}
            </h2>
          </>
        ) : null}
        <TemplateChoice content={content} value={value} onChange={onChange} fontClassName={fontClassName} />
      </div>
      <TemplateActionBar
        selected={value ? getTemplate(value) : null}
        isCreating={isCreating}
        errorMessage={errorMessage}
        onBack={onBack}
        onCreate={() => {
          if (value) onCreate(value);
        }}
      />
      <Building isOn={isCreating} name={content.basics.name} templateId={value} />
    </div>
  );
}
