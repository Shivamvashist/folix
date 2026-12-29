import type { SectionId } from '@folix/schema';
import type { ReactNode } from 'react';

import { getThemeStyle } from '../theme-style';
import { EditableLink, getVisibleSections, isBetween, toIndexLabel } from '../parts';
import type { TemplateProps } from '../types';
import { SCROLL_TOP } from '../page';
import { FOLIO_SECTIONS, SECTION_TITLES } from './sections';

/**
 * Folio: an editorial, light template that reads like a magazine feature. A very large serif
 * headline, a numbered index of the page, and each section set against a narrow margin column
 * that carries its number and name.
 *
 * Colours are fixed to this template (it does not use the app's theme), except the accent,
 * which the owner picks.
 */

const PAPER = 'bg-[oklch(0.975_0.008_85)] text-[oklch(0.19_0.01_60)]';
const FOLIO_MUTED = 'text-[oklch(0.46_0.012_60)]';
const FOLIO_LINE = 'border-[oklch(0.19_0.01_60)]/15';
const FOLIO_LABEL = `font-mono text-[0.7rem] tracking-[0.16em] uppercase ${FOLIO_MUTED}`;

export function FolioTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  // The headline is the page's title. Without one, the name is.
  const hasHeadline = ui.isEditing || basics.headline.text.trim() !== '';
  const sections = getVisibleSections(content);

  return (
    // Container queries inside the template respond to this element, not the browser window.
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'light')}
        className={`${PAPER} min-h-full font-sans wrap-break-word antialiased`}
      >
        <div className="mx-auto max-w-6xl px-5 @2xl:px-10">
          {/* Masthead */}
          <header
            className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b py-5 ${FOLIO_LINE}`}
          >
            <ui.Text
              as={hasHeadline ? 'span' : 'h1'}
              path="basics.name"
              value={basics.name}
              label="Name"
              placeholder="Your name"
              className="font-mono text-xs font-medium tracking-[0.16em] uppercase"
            />
            {ui.isEditing || basics.availability.trim() ? (
              <p className="flex items-center gap-2 text-sm">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-(--t-accent) ring-4 ring-(--t-accent)/25"
                />
                <ui.Text
                  path="basics.availability"
                  value={basics.availability}
                  label="Availability"
                  placeholder="Open to new work"
                />
              </p>
            ) : null}
          </header>

          {/* Opening spread */}
          <section className="grid gap-10 py-16 @2xl:py-24 @5xl:grid-cols-[1fr_15rem] @5xl:gap-16">
            <div>
              <p className={`${FOLIO_LABEL} flex flex-wrap gap-x-3`}>
                <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
                {isBetween(ui, basics.role, basics.location) ? <span aria-hidden="true">/</span> : null}
                <ui.Text
                  path="basics.location"
                  value={basics.location}
                  label="Location"
                  placeholder="Your city"
                />
              </p>
              <ui.Text
                as="h1"
                path="basics.headline"
                value={basics.headline.text}
                label="Headline"
                placeholder="One sentence about what you do"
                className="mt-7 font-folio text-[clamp(2.75rem,7.4cqi,6.75rem)] leading-[0.98] font-normal tracking-[-0.035em] text-balance"
              />
            </div>

            {/* The index: this page's table of contents */}
            <nav aria-label="Sections" className="@5xl:pt-14">
              <p className={FOLIO_LABEL}>Index</p>
              <ol className={`mt-4 border-t ${FOLIO_LINE}`}>
                {sections.map((sectionId, index) => (
                  <li key={sectionId} className={`border-b ${FOLIO_LINE}`}>
                    <a
                      href={`#${sectionId}`}
                      className="group flex items-baseline justify-between py-2.5 text-sm transition-colors hover:text-(--t-accent-text)"
                    >
                      <span>{SECTION_TITLES[sectionId]}</span>
                      <span className={`font-mono text-xs tabular-nums ${FOLIO_MUTED}`}>
                        {toIndexLabel(index)}
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </section>

          {sections.map((sectionId, index) => (
            <FolioSection key={sectionId} id={sectionId} index={index}>
              {FOLIO_SECTIONS[sectionId]({ content, theme, ui })}
            </FolioSection>
          ))}

          <footer
            className={`flex flex-wrap items-center justify-between gap-4 border-t py-8 text-sm ${FOLIO_LINE}`}
          >
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {basics.links.map((link, linkIndex) => (
                <li key={link.id} className="group relative">
                  <EditableLink
                    ui={ui}
                    path={`basics.links.${linkIndex}`}
                    link={link}
                    className="underline decoration-(--t-accent) decoration-2 underline-offset-4"
                  />
                  <ui.ItemActions list="basics.links" index={linkIndex} label="link" />
                </li>
              ))}
              <li>
                <ui.AddItem list="basics.links" label="Add link" />
              </li>
            </ul>
          </footer>
        </div>
      </div>
    </div>
  );
}

type FolioSectionProps = {
  id: SectionId;
  index: number;
  children: ReactNode;
};

/** A section with its number and name in the margin, like a running head. */
function FolioSection({ id, index, children }: FolioSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`grid ${SCROLL_TOP} gap-8 border-t py-14 @2xl:py-20 @5xl:grid-cols-[11rem_1fr] @5xl:gap-12 ${FOLIO_LINE}`}
    >
      <div className="@5xl:sticky @5xl:top-[calc(var(--page-top,0px)+2rem)] @5xl:self-start">
        <p className={`font-mono text-xs tabular-nums ${FOLIO_MUTED}`}>{toIndexLabel(index)}</p>
        <h2 id={`${id}-title`} className="mt-2 font-folio text-3xl tracking-tight">
          {SECTION_TITLES[id]}
        </h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
