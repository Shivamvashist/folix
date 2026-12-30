import type { PortfolioContent, SectionId } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { fitName } from '../fit-name';
import { getVisibleSections, visiblePoints } from '../parts';
import { toSeed } from '../seed';
import { getHeadingWidth } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { Court } from './court';
import { Decree } from './decree';
import { Contact, Roles, Schools, Skills } from './sections';
import { COLUMN, FOCUS, MUTED, SECTION_TITLE, SIDES, TITLE, VIEW, WORDS } from './style';
import { getTools, Projects } from './work';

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
 * Mantle: an audience in the hall of a castle at night. A mask closes over a dark hood and opens its
 * eyes. The camera then goes through the hall: past a forged seal for every project, back to the figure
 * that puts on a piece of armour for every role, and to rings of light with the skills written on them.
 * At the end the figure listens while the visitor writes. The figure and its world are Folix's own.
 */
export function MantleTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const letter = getHeadingWidth(theme, 'grenze-gotisch');
  const chapters = getChapters(content, ui);
  return (
    <Court
      theme={theme}
      isEditing={ui.isEditing}
      seals={content.projects.map((project) => ({
        seed: toSeed(project.id),
        rays: visiblePoints(ui, project.highlights).length,
        rivets: getTools(project).length,
      }))}
      groups={content.skills.map((group) => group.items.filter((item) => item.trim() !== ''))}
      roleCount={content.experience.length}
      stops={chapters.map((id) => ({ id, label: LINKS[id] }))}
    >
      <Opening content={content} ui={ui} letter={letter} chapters={chapters} />
      <About content={content} ui={ui} />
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
    </Court>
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
  const beside = fitName(basics.name, { width: 44, height: 36, smallest: 2.6, letter });
  const under = fitName(basics.name, { width: 86, height: 60, smallest: 6, letter });
  return (
    <header
      data-place="opening"
      data-side="left"
      className={`flex min-h-[calc(100svh-var(--page-top,0px))] flex-col pb-10 @4xl:pb-14 ${SIDES}`}
    >
      <nav aria-label="On this page" className="hidden pt-9 @4xl:block">
        <ul className="flex flex-wrap gap-x-8 gap-y-2 text-[1.0625rem]">
          {chapters.map((chapter) => (
            <li key={chapter}>
              <a
                href={`#${chapter}`}
                className={`relative inline-block py-2.5 before:absolute before:-bottom-0.5 before:left-1/2 before:size-1.5 before:-translate-x-1/2 before:scale-0 before:-rotate-45 before:bg-(--light) before:shadow-[0_0_10px_1px_var(--light)] before:transition before:duration-400 hover:before:scale-100 hover:before:rotate-45 motion-reduce:before:transition-none ${FOCUS}`}
              >
                {LINKS[chapter]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div data-words="" className={`mt-auto @4xl:my-auto @4xl:py-10 ${WORDS} @4xl:w-[46cqi]`}>
        <h1
          style={{ '--beside': `${beside.size}cqi`, '--under': `${under.size}cqi` } as CSSProperties}
          className={`text-[length:min(var(--under),19cqi)] @4xl:text-[length:min(var(--beside),13rem,27svh)] ${TITLE} leading-[0.86]`}
        >
          <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
        </h1>
        <p className={`mt-6 flex flex-wrap gap-x-5 text-[1.125rem] ${MUTED}`}>
          <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
          <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
        </p>
        <ui.Text
          as="p"
          path="basics.headline"
          value={basics.headline.text}
          label="Headline"
          placeholder="One sentence about what you do"
          className="mt-6 max-w-[25em] text-[clamp(1.2rem,1.7cqi,1.65rem)] leading-[1.42] text-pretty @4xl:mt-8"
        />
        <ui.Text
          as="p"
          path="basics.availability"
          value={basics.availability}
          label="Availability"
          placeholder="Open to new work"
          className="mt-7 flex items-center gap-3.5 text-[1.0625rem] before:size-2 before:shrink-0 before:rotate-45 before:bg-(--light) before:shadow-[0_0_12px_2px_var(--light)] @4xl:mt-10"
        />
      </div>
    </header>
  );
}

/** Tall enough to be read by torchlight, a few words at a time. */
function About({ content, ui }: { content: PortfolioContent; ui: TemplateUi }) {
  const { bio } = content.basics;
  if (!getVisibleSections(content).includes('about') || (!ui.isEditing && bio.text.trim() === ''))
    return null;
  const look = 'mt-8 text-[clamp(1.2rem,1.75cqi,1.7rem)] leading-[1.55] text-pretty';
  return (
    <section
      id="about"
      aria-label="About"
      data-place="about"
      data-side="right"
      className={`flex flex-col justify-center ${SIDES} ${VIEW} @4xl:py-[40svh]`}
    >
      <div data-words="" className={`${WORDS} ${COLUMN.right}`}>
        <h2 className={SECTION_TITLE}>About</h2>
        {ui.isEditing ? (
          <ui.Text
            as="p"
            path="basics.bio"
            value={bio.text}
            label="About you"
            placeholder="A short paragraph about you and how you work"
            className={look}
          />
        ) : (
          <Decree text={bio.text} className={look} />
        )}
      </div>
    </section>
  );
}
