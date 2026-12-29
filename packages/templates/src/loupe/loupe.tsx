import type { PortfolioContent } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { fitName } from '../fit-name';
import { getMailto, getVisibleSections } from '../parts';
import { getHeadingWidth, getThemeStyle } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { readYears } from '../years';
import { SCROLL_TOP } from '../page';
import { BackToSheet } from './back-to-sheet';
import { buildFrames, type Frame, toGrid } from './frames';
import { Lamp } from './lamp';
import { LightTable } from './light-table';
import { Contact, LoupeSection, Schooling, SkillIndex } from './sections';
import { Sheet } from './sheet';
import { NameLines } from './strip';
import { MUTED, TITLE } from './style';
import { Projects, Roles } from './work';

const TITLES = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Index of skills',
  education: 'Education',
  contact: 'Get in touch',
} as const;

/** A headline longer than this is set smaller, so it does not fill the first screen. */
const LONG_HEADLINE = 110;
/** The room the name has on the strip, in hundredths of the sheet's width. */
const STRIP = { width: 60, height: 13.5, smallest: 3.6 };

/**
 * Loupe: a career photographed onto one sheet of film, the way archives kept whole libraries.
 * The name can be read by eye, everything else needs the glass, and the same words are set at
 * full size beside it. The sheet stays in view while the text runs past, and the glass rests on
 * whatever is being read, so the whole and the detail are always both there.
 */
export function LoupeTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  const sections = getVisibleSections(content).filter((id) => id !== 'about');
  const frames = buildFrames(content);
  const name = fitName(basics.name, { ...STRIP, letter: getHeadingWidth(theme, 'atkinson') });
  // Nothing to look closer at: in the editor, or when every section is hidden.
  const isStill = ui.isEditing || frames.length === 0;

  return (
    <div className="@container min-h-full">
      <LightTable
        targets={frames.map((frame) => frame.targetId)}
        isStill={isStill}
        style={getThemeStyle(theme, 'light')}
        className="min-h-full overflow-x-clip bg-(--table) font-loupe-text text-[1.0625rem] wrap-break-word text-(--ink) antialiased selection:bg-[color-mix(in_oklch,var(--t-accent)_55%,transparent)]"
      >
        <div className="mx-auto grid max-w-[96rem] gap-x-[4.5cqi] gap-y-10 px-[4cqi] @5xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <div className="pt-[4cqi] @5xl:sticky @5xl:top-(--page-top,0px) @5xl:self-start @5xl:py-8">
            <div
              style={{ '--aspect': toGrid(frames.length).aspect } as CSSProperties}
              className="mx-auto w-full @5xl:max-w-[max(26rem,calc((100svh-var(--page-top,0px)-6.5rem)*var(--aspect)))]"
            >
              <Sheet
                heading={
                  <h1
                    className={`min-w-0 [overflow-wrap:anywhere] ${TITLE}`}
                    style={{ fontSize: `${name.size}cqw`, lineHeight: 0.92 }}
                  >
                    {ui.isEditing ? (
                      <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
                    ) : (
                      <NameLines name={name} />
                    )}
                  </h1>
                }
                name={name}
                role={basics.role}
                place={basics.location}
                frames={frames}
                years={readYears(content)}
                blankNote={getMailto(content) ? 'Still blank. Yours could go here.' : ''}
                isStill={isStill}
              />
              {isStill ? null : (
                <p className={`relative mt-4 text-sm ${MUTED}`}>
                  <span className="pointer-coarse:hidden">
                    Everything on one sheet. Point at a frame to read it, or just scroll.
                  </span>
                  <span className="hidden pointer-coarse:inline">
                    Everything on one sheet. Drag the glass, or tap a frame to read it.
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Above the sheet, so the light around it never washes over the words. */}
          <div className="relative z-10 pb-24 @5xl:pt-8 @5xl:pb-40">
            <Opening content={content} ui={ui} isAboutVisible={isAboutVisible} />
            {sections.map((sectionId) => (
              <LoupeSection key={sectionId} id={sectionId} title={TITLES[sectionId]}>
                {renderSection(sectionId, content, ui, frames)}
              </LoupeSection>
            ))}
            {isStill ? null : <BackToSheet count={frames.length} />}
          </div>
        </div>
      </LightTable>
    </div>
  );
}

type OpeningProps = { content: PortfolioContent; ui: TemplateUi; isAboutVisible: boolean };

function Opening({ content, ui, isAboutVisible }: OpeningProps) {
  const { basics } = content;
  return (
    <div id="about" {...(isAboutVisible ? { 'data-frame': '' } : {})} className={SCROLL_TOP}>
      <div className="flex items-start justify-between gap-6">
        <p className={`flex flex-wrap gap-x-4 py-1.5 ${MUTED}`}>
          <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
          <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
        </p>
        {ui.isEditing ? null : <Lamp />}
      </div>
      <ui.Text
        as="p"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className={`mt-10 text-balance @5xl:mt-[max(4rem,9svh)] ${basics.headline.text.length > LONG_HEADLINE ? 'text-[clamp(1.5rem,2.6cqi,2.25rem)] leading-[1.15]' : 'text-[clamp(1.9rem,3.9cqi,3.4rem)] leading-[1.06]'} ${TITLE}`}
      />
      {isAboutVisible ? (
        <ui.Text
          as="p"
          path="basics.bio"
          value={basics.bio.text}
          label="About you"
          placeholder="A short paragraph about you and how you work"
          className={`mt-6 max-w-2xl text-lg leading-relaxed text-pretty ${MUTED}`}
        />
      ) : null}
      <ui.Text
        as="p"
        path="basics.availability"
        value={basics.availability}
        label="Availability"
        placeholder="Open to new work"
        className="mt-6 inline-block rounded-[3px] bg-(--t-accent) px-2.5 py-1 text-[0.95rem] font-bold text-(--t-on-accent)"
      />
    </div>
  );
}

function renderSection(
  sectionId: keyof typeof TITLES,
  content: PortfolioContent,
  ui: TemplateUi,
  frames: readonly Frame[],
): ReactNode {
  switch (sectionId) {
    case 'projects':
      return <Projects content={content} ui={ui} frames={frames} />;
    case 'experience':
      return <Roles content={content} ui={ui} frames={frames} />;
    case 'skills':
      return <SkillIndex content={content} ui={ui} frames={frames} />;
    case 'education':
      return <Schooling content={content} ui={ui} />;
    case 'contact':
      return <Contact content={content} ui={ui} />;
  }
}
