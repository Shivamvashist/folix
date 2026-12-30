import type { PortfolioContent, SectionId } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { fitName } from '../fit-name';
import { getVisibleSections } from '../parts';
import { getHeadingWidth } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { Contact, Roles, Schools, Skills } from './sections';
import { FOCUS, MUTED, QUIET_LINK, SECTION_TITLE, TITLE } from './style';
import { WheelStage } from './wheel-stage';
import { Projects } from './work';
import { WorkshopProvider } from './workshop';

type Chapter = Exclude<SectionId, 'about'>;
const TITLES: Record<Chapter, string> = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Get in touch',
};
/** Short enough for the row of links at the top. */
const LINKS: Record<Chapter, string> = {
  projects: 'Work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};

/**
 * Kiln: a potter's studio in one pot. It is thrown on the wheel as the page opens, dipped into glaze on
 * the way to the work, fired beside the roles, and stands finished at the end with whatever shape the
 * visitor gave it. Every project is a piece from the same studio.
 */
export function KilnTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const letter = getHeadingWidth(theme, 'gloock');
  const chapters = getChapters(content, ui);
  return (
    <WorkshopProvider theme={theme} isEditing={ui.isEditing}>
      <WheelStage>
        <Opening content={content} ui={ui} letter={letter} chapters={chapters} />
        <About content={content} ui={ui} />
      </WheelStage>
      {chapters.map((chapter) => {
        const props = { content, ui, title: TITLES[chapter] };
        switch (chapter) {
          case 'projects':
            return <Projects key={chapter} {...props} letter={letter} />;
          case 'experience':
            return <Roles key={chapter} {...props} />;
          case 'skills':
            return <Skills key={chapter} {...props} />;
          case 'education':
            return <Schools key={chapter} {...props} />;
          case 'contact':
            return <Contact key={chapter} {...props} />;
        }
      })}
    </WorkshopProvider>
  );
}

/** The sections after the opening. A list with nothing on it has no place on a published page. */
function getChapters(content: PortfolioContent, ui: TemplateUi): Chapter[] {
  return getVisibleSections(content).filter(
    (section): section is Chapter =>
      section !== 'about' && (section === 'contact' || ui.isEditing || content[section].length > 0),
  );
}

type OpeningProps = {
  content: PortfolioContent;
  ui: TemplateUi;
  letter: number;
  chapters: readonly Chapter[];
};

function Opening({ content, ui, letter, chapters }: OpeningProps) {
  const { basics } = content;
  const beside = fitName(basics.name, { width: 41, height: 30, smallest: 2.4, letter });
  const under = fitName(basics.name, { width: 84, height: 60, smallest: 6, letter });
  return (
    <header className="flex flex-col pt-6 pb-20 @4xl:min-h-[calc(100svh-var(--page-top,0px))] @4xl:pt-9 @4xl:pb-14">
      <nav aria-label="On this page" className="hidden @4xl:block">
        <ul className="flex flex-wrap gap-x-7 gap-y-2 text-[1.0625rem]">
          {chapters.map((chapter) => (
            <li key={chapter}>
              <a href={`#${chapter}`} className={`inline-block py-2 ${QUIET_LINK} ${FOCUS}`}>
                {LINKS[chapter]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="my-auto @4xl:py-10">
        <h1
          style={
            {
              '--beside': `${beside.size}cqi`,
              '--under': `${under.size}cqi`,
            } as CSSProperties
          }
          className={`text-[length:min(var(--under),17cqi)] @4xl:text-[length:min(var(--beside),11rem,22svh)] ${TITLE}`}
        >
          <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
        </h1>
        <p className={`mt-5 flex flex-wrap gap-x-5 text-[1.125rem] ${MUTED}`}>
          <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
          <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
        </p>
        <ui.Text
          as="p"
          path="basics.headline"
          value={basics.headline.text}
          label="Headline"
          placeholder="One sentence about what you do"
          className="mt-8 max-w-[24em] text-[clamp(1.25rem,1.75cqi,1.7rem)] leading-[1.42] text-pretty"
        />
      </div>
      <ui.Text
        as="p"
        path="basics.availability"
        value={basics.availability}
        label="Availability"
        placeholder="Open to new work"
        className="mt-8 flex items-center gap-3 text-[1.0625rem] before:size-3 before:shrink-0 before:rounded-full before:bg-(--glaze) before:shadow-[inset_1px_1px_2px_rgb(255_255_255/0.6),inset_-1px_-1px_2px_rgb(0_0_0/0.25)] @4xl:mt-0"
      />
    </header>
  );
}

/** Tall enough for the pot to go through the glaze while somebody reads. */
function About({ content, ui }: { content: PortfolioContent; ui: TemplateUi }) {
  const { bio } = content.basics;
  if (!getVisibleSections(content).includes('about') || (!ui.isEditing && bio.text.trim() === ''))
    return null;
  return (
    <section
      id="about"
      aria-label="About"
      className="flex min-h-[84svh] flex-col justify-center pb-[12svh] @4xl:min-h-[165svh] @4xl:pb-[30svh]"
    >
      <h2 className={SECTION_TITLE}>About</h2>
      <ui.Text
        as="p"
        path="basics.bio"
        value={bio.text}
        label="About you"
        placeholder="A short paragraph about you and how you work"
        className="mt-7 max-w-[32em] text-[clamp(1.125rem,1.45cqi,1.4rem)] leading-[1.6] text-pretty"
      />
    </section>
  );
}
