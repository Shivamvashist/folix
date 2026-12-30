import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { getVisibleSections, toAnchorId } from '../parts';
import { getHeadingWidth } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import type { RibbonStop } from './ribbons';
import { Room } from './room';
import { Contact, Leaf, LeafTitle, Project, Roles, Schools, Skills, TITLES } from './sections';
import { type Chapter, getChapters, getSpreads, OPENING } from './spreads';
import { CARD, getTitleFit, MUTED, TITLE } from './style';

/** Short enough for a ribbon. */
const RIBBONS: Record<Chapter, string> = {
  projects: 'Work',
  experience: 'Roles',
  skills: 'Skills',
  education: 'Study',
  contact: 'Write',
};

/**
 * Unfold: a pop-up book on a table. It opens by itself, and from there the page turns its leaves.
 * Every project is a scene of its own, cut from paper and standing on two pages, and folds flat again
 * when the next one opens. The words are ordinary text beside it.
 */
export function UnfoldTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const chapters = getChapters(content);
  const letter = getHeadingWidth(theme, 'bagel-fat');
  return (
    <div className="@container min-h-full">
      <Room
        name={content.basics.name.trim() || 'Hello'}
        theme={theme}
        spreads={getSpreads(content)}
        stops={getStops(content, chapters)}
        isStill={ui.isEditing}
      >
        <Opening content={content} ui={ui} letter={letter} />
        {chapters.map((chapter) =>
          chapter === 'projects' ? (
            <Projects key={chapter} content={content} ui={ui} letter={letter} />
          ) : (
            <Leaf key={chapter} id={chapter} label={TITLES[chapter]}>
              <LeafTitle>{TITLES[chapter]}</LeafTitle>
              {renderChapter(chapter, content, ui)}
            </Leaf>
          ),
        )}
      </Room>
    </div>
  );
}

function getStops(content: PortfolioContent, chapters: readonly Chapter[]): RibbonStop[] {
  return chapters.flatMap((chapter) => {
    if (chapter !== 'projects') return [{ id: chapter, label: RIBBONS[chapter], spreads: [chapter] }];
    const spreads = content.projects.map((project) => toAnchorId('work', project.id));
    const [first] = spreads;
    return first ? [{ id: first, label: RIBBONS.projects, spreads }] : [];
  });
}

function renderChapter(
  chapter: Exclude<Chapter, 'projects'>,
  content: PortfolioContent,
  ui: TemplateUi,
): ReactNode {
  switch (chapter) {
    case 'experience':
      return <Roles content={content} ui={ui} />;
    case 'skills':
      return <Skills content={content} ui={ui} />;
    case 'education':
      return <Schools content={content} ui={ui} />;
    case 'contact':
      return <Contact content={content} ui={ui} />;
  }
}

type PartProps = { content: PortfolioContent; ui: TemplateUi; letter: number };

function Projects({ content, ui, letter }: PartProps) {
  return (
    <>
      {content.projects.map((project, index) => (
        <Project
          key={project.id}
          ui={ui}
          project={project}
          index={index}
          letter={letter}
          heading={index === 0 ? <h2 className={`mb-3 text-lg ${MUTED}`}>{TITLES.projects}</h2> : null}
        />
      ))}
      <ui.AddItem list="projects" label="Add project" className="mb-10" />
    </>
  );
}

function Opening({ content, ui, letter }: PartProps) {
  const { basics } = content;
  return (
    <Leaf id={OPENING} label="Introduction">
      <h1
        style={getTitleFit(basics.name, letter)}
        className={`text-[length:min(var(--under),13cqi,4rem)] text-balance @4xl:text-[length:min(var(--beside),clamp(2.75rem,6cqi,6rem))] ${TITLE}`}
      >
        <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
      </h1>
      <p className={`mt-4 flex flex-wrap gap-x-4 text-[1.05rem] ${MUTED}`}>
        <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
        <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
      </p>
      <ui.Text
        as="p"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className="mt-7 text-[clamp(1.25rem,1.9cqi,1.75rem)] leading-snug font-medium text-pretty"
      />
      {getVisibleSections(content).includes('about') ? (
        <ui.Text
          as="p"
          path="basics.bio"
          value={basics.bio.text}
          label="About you"
          placeholder="A short paragraph about you and how you work"
          className="mt-5 max-w-[34em] leading-relaxed text-pretty"
        />
      ) : null}
      <ui.Text
        as="p"
        path="basics.availability"
        value={basics.availability}
        label="Availability"
        placeholder="Open to new work"
        className={`mt-8 w-fit rounded-[0.4rem] px-4 py-2 ${CARD}`}
      />
    </Leaf>
  );
}
