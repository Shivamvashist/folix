'use client';

import { createDemoContent, DEMO_AVATAR_ID, type TemplateId, type Theme } from '@folix/schema';
import { TEMPLATE_COLLECTIONS } from '@folix/templates';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';

import { Reveal } from '@/components/shared/reveal';
import { type CollectionChoice, CollectionFilter } from '@/components/templates/collection-filter';
import { MoodPad } from '@/components/templates/mood-pad';
import { TemplateCard, toCardId } from '@/components/templates/template-card';
import { type Look, TryOnBar } from '@/components/templates/try-on-bar';

type TemplateGalleryProps = {
  fontClassName: string;
  /** False when both portfolio slots are used: "Use this template" is then hidden. */
  canCreate: boolean;
};

/** How long a card stays outlined after the mood pad points at it. */
const FOUND_MS = 1800;

/**
 * Every template as a live page, grouped into collections. A name, accent and font can be
 * tried on all of them at once, and the mood pad suggests one by feeling.
 */
export function TemplateGallery({ fontClassName, canCreate }: TemplateGalleryProps) {
  const [choice, setChoice] = useState<CollectionChoice>('all');
  const [look, setLook] = useState<Look>({ name: '', accent: 'lime', font: undefined });
  const [found, setFound] = useState<TemplateId | null>(null);

  // The controls answer at once and the pages catch up: every template re-renders per change.
  const worn = useDeferredValue(look);
  const content = useMemo(() => {
    const demo = createDemoContent();
    const name = worn.name.trim() || demo.basics.name;
    return { ...demo, basics: { ...demo.basics, name } };
  }, [worn.name]);
  const theme = useMemo<Theme>(
    () => ({
      accent: worn.accent,
      avatar: DEMO_AVATAR_ID,
      ...(worn.font ? { fonts: { heading: worn.font } } : {}),
    }),
    [worn.accent, worn.font],
  );

  // Runs after the filter has been cleared, so the card is on the page to scroll to.
  useEffect(() => {
    if (!found) return;
    const card = document.getElementById(toCardId(found));
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card?.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth', block: 'center' });
    // The preview is full of links too, but it is inert: only the card's own can take the focus.
    card?.querySelector<HTMLElement>('a:not([inert] a)')?.focus({ preventScroll: true });
    const timer = setTimeout(() => setFound(null), FOUND_MS);
    return () => clearTimeout(timer);
  }, [found]);

  function handleShow(templateId: TemplateId) {
    setChoice('all');
    setFound(templateId);
  }

  const collections = TEMPLATE_COLLECTIONS.filter(({ id }) => choice === 'all' || choice === id);

  return (
    // The font class covers the controls too: they show a font in its own letters.
    <div className={fontClassName}>
      <MoodPad onShow={handleShow} />

      <div className="mt-10">
        <CollectionFilter value={choice} onChange={setChoice} />
      </div>
      <div className="z-20 mt-4 sm:sticky sm:top-24">
        <TryOnBar look={look} onChange={setLook} />
      </div>

      <div className="mt-10 space-y-20">
        {collections.map((collection) => (
          <section key={collection.id} aria-labelledby={`collection-${collection.id}`}>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <h2
                id={`collection-${collection.id}`}
                className="font-display text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                {collection.name}
              </h2>
              <p className="text-muted-foreground">{collection.description}</p>
            </div>
            <ul className="mt-6 grid gap-6 lg:grid-cols-2">
              {collection.templates.map((template, index) => {
                const isWide = index === 0 && collection.templates.length % 2 === 1;
                return (
                  <Reveal
                    as="li"
                    key={template.id}
                    delay={index * 0.06}
                    className={isWide ? 'lg:col-span-2' : undefined}
                  >
                    <TemplateCard
                      template={template}
                      content={content}
                      theme={theme}
                      canCreate={canCreate}
                      isWide={isWide}
                      isFound={found === template.id}
                    />
                  </Reveal>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
