import type { PortfolioContent } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { fitName } from '../fit-name';
import { getVisibleSections } from '../parts';
import { getHeadingWidth, getThemeStyle } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { Lens } from './lens';
import { collectPrint } from './microprint';
import { Contact, LoupeSection, Schooling, SkillIndex } from './sections';
import { MUTED, PAPER, TITLE } from './style';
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
/** The room the name has, in hundredths of the page's width. */
const ROOM = { width: 96, height: 33, smallest: 6 };

/**
 * Loupe: look closer. The name fills the page in solid ink, until a glass passes over it and the
 * letters turn out to be printed from the work itself, as small as the print on a banknote. The
 * page below keeps to that one idea: titles come into focus, a viewfinder frames what is read,
 * and the lines between sections are words.
 */
export function LoupeTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const sections = getVisibleSections(content);
  const words = collectPrint(content);
  const name = fitName(basics.name || 'Your name', { ...ROOM, letter: getHeadingWidth(theme, 'atkinson') });

  return (
    <div className="@container min-h-full">
      <div
        style={{ ...getThemeStyle(theme, 'light'), ...PAPER } as CSSProperties}
        className="min-h-full overflow-x-clip bg-(--paper) font-loupe-text text-[1.0625rem] wrap-break-word text-(--ink) antialiased selection:bg-[color-mix(in_oklch,var(--t-accent)_55%,transparent)]"
      >
        <div className="mx-auto max-w-[100rem] px-[5cqi]">
          <header className="flex min-h-[calc(100svh-var(--page-top,0px))] flex-col justify-between gap-y-12 pt-7 pb-10 @3xl:pb-14">
            <div className={`flex flex-wrap justify-between gap-x-8 gap-y-1 ${MUTED}`}>
              <p className="flex flex-wrap gap-x-5">
                <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
                <ui.Text
                  path="basics.location"
                  value={basics.location}
                  label="Location"
                  placeholder="Your city"
                />
              </p>
              <ui.Text
                as="p"
                path="basics.availability"
                value={basics.availability}
                label="Availability"
                placeholder="Open to new work"
                className="rounded-[3px] bg-(--t-accent) px-2.5 py-0.5 font-bold text-(--t-on-accent)"
              />
            </div>

            <div>
              <Lens words={words} isStill={ui.isEditing} className="-mx-[5cqi] px-[5cqi] py-[6cqi]">
                <h1
                  data-name
                  className={`-ml-[0.05em] w-fit max-w-full [overflow-wrap:anywhere] ${TITLE} tracking-[-0.045em]`}
                  style={{ fontSize: `min(${name.size}cqi, ${name.size}rem)`, lineHeight: 0.92 }}
                >
                  {ui.isEditing ? (
                    <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
                  ) : (
                    name.lines.map((line, index) => (
                      <span key={index} className="block">
                        {line}{' '}
                      </span>
                    ))
                  )}
                </h1>
              </Lens>
              {ui.isEditing || words.length === 0 ? null : (
                <p className={`text-sm ${MUTED}`}>Look closer: the name is printed from the work below.</p>
              )}
            </div>

            <Opening content={content} ui={ui} isAboutVisible={sections.includes('about')} />
          </header>

          <div className="pb-24 @3xl:pb-36">
            {sections.map((id) =>
              id === 'about' ? null : (
                <LoupeSection key={id} id={id} title={TITLES[id]} isStill={ui.isEditing}>
                  {renderSection(id, content, ui)}
                </LoupeSection>
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type OpeningProps = { content: PortfolioContent; ui: TemplateUi; isAboutVisible: boolean };

function Opening({ content, ui, isAboutVisible }: OpeningProps) {
  const { basics } = content;
  const isLong = basics.headline.text.length > LONG_HEADLINE;
  return (
    <div
      id="about"
      className="grid gap-x-[5cqi] gap-y-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:items-end"
    >
      <ui.Text
        as="p"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className={`text-balance ${isLong ? 'text-[clamp(1.35rem,2.1cqi,1.9rem)] leading-[1.18]' : 'text-[clamp(1.7rem,3cqi,2.75rem)] leading-[1.06]'} ${TITLE}`}
      />
      {isAboutVisible ? (
        <ui.Text
          as="p"
          path="basics.bio"
          value={basics.bio.text}
          label="About you"
          placeholder="A short paragraph about you and how you work"
          className={`max-w-2xl text-lg leading-relaxed text-pretty ${MUTED}`}
        />
      ) : null}
    </div>
  );
}

function renderSection(id: keyof typeof TITLES, content: PortfolioContent, ui: TemplateUi): ReactNode {
  switch (id) {
    case 'projects':
      return <Projects content={content} ui={ui} />;
    case 'experience':
      return <Roles content={content} ui={ui} />;
    case 'skills':
      return <SkillIndex content={content} ui={ui} />;
    case 'education':
      return <Schooling content={content} ui={ui} />;
    case 'contact':
      return <Contact content={content} ui={ui} />;
  }
}
