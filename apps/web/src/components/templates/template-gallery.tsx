'use client';

import { createDemoContent, type TemplateId, type Theme } from '@folix/schema';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';

import { usePremium } from '@/components/premium/premium-provider';
import { type CollectionChoice, CollectionFilter } from '@/components/templates/collection-filter';
import { DEMO_THEME } from '@/components/templates/demo-theme';
import { MoodPad } from '@/components/templates/mood-pad';
import { TemplateCard, toCardId } from '@/components/templates/template-card';
import { useTemplates } from '@/components/templates/templates-context';
import { type Look, TryOnBar } from '@/components/templates/try-on-bar';
import { isComingSoon } from '@/config/premium';

type TemplateGalleryProps = {
  fontClassName: string;
  /** False when both portfolio slots are used: "Use this template" is then hidden. */
  canCreate: boolean;
};

/** How long a card stays outlined after the mood pad points at it. */
const FOUND_MS = 1800;

/**
 * Every template, grouped into collections. They are pictures until somebody looks closer at one, or tries
 * a name, an accent or a font on all of them at once. The mood pad suggests one by feeling.
 */
export function TemplateGallery({ fontClassName, canCreate }: TemplateGalleryProps) {
  const [choice, setChoice] = useState<CollectionChoice>('all');
  const [look, setLook] = useState<Look>({ name: '', accent: DEMO_THEME.accent, font: undefined });
  const [found, setFound] = useState<TemplateId | null>(null);

  // The controls answer at once and the pages catch up: every page in view re-renders per change.
  const worn = useDeferredValue(look);
  const content = useMemo(() => {
    const demo = createDemoContent();
    const name = worn.name.trim() || demo.basics.name;
    return { ...demo, basics: { ...demo.basics, name } };
  }, [worn.name]);
  const theme = useMemo<Theme>(
    () => ({
      ...DEMO_THEME,
      accent: worn.accent,
      ...(worn.font ? { fonts: { heading: worn.font } } : {}),
    }),
    [worn.accent, worn.font],
  );

  const isTriedOn = worn.name.trim() !== '' || worn.accent !== DEMO_THEME.accent || worn.font !== undefined;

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

  const { isPremium } = usePremium();
  const collections = useTemplates()
    .collections.filter(({ id }) => choice === 'all' || choice === id)
    // What can be had leads, and what is coming soon stands behind it.
    .map((collection) => ({
      ...collection,
      templates: [...collection.templates].sort(
        (a, b) => Number(isComingSoon(a.id, isPremium)) - Number(isComingSoon(b.id, isPremium)),
      ),
    }));

  return (
    // The font class covers the controls too: they show a font in its own letters.
    <div className={fontClassName}>
      <MoodPad onShow={handleShow} />

      <div className="mt-8">
        <CollectionFilter value={choice} onChange={setChoice} />
      </div>
      <div className="z-20 mt-4 sm:sticky sm:top-[calc(var(--bar)+0.75rem)]">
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
            <ul className="mt-6 grid gap-6 lg:grid-cols-6">
              {collection.templates.map((template, index) => {
                const isWide = index === 0;
                return (
                  <li
                    key={template.id}
                    className={isWide ? 'lg:col-span-6' : getSpan(collection.templates.length - 1)}
                  >
                    <TemplateCard
                      template={template}
                      content={content}
                      theme={theme}
                      isTriedOn={isTriedOn}
                      canCreate={canCreate}
                      isWide={isWide}
                      isFound={found === template.id}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** The cards under the lead stand three in a row where that comes out even, and two otherwise. */
const getSpan = (count: number) => (count % 3 === 0 ? 'lg:col-span-2' : 'lg:col-span-3');
