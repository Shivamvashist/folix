import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { getVisibleSections, toAnchorId } from '../parts';
import { getThemeStyle } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { Diorama } from './diorama';
import { Pip } from './pip';
import { type Room, Rooms } from './rooms';
import { AlcoveSection, ContactWall, Keys, Plaques, ProjectStory, Steps } from './sections';
import { INK, MUTED, TITLE } from './style';
import { SunArc, Sunlight } from './sunlight';

const TITLES = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Come and say hello',
} as const;

/** A name longer than this is set smaller, so it does not fill the first screen. */
const LONG_NAME = 22;

/**
 * Alcove: a chalk wall in daylight. Everything is either cut into it or set on it, and one sun,
 * which visitors can move, lights all of it. Projects are niches with small paper scenes
 * inside. A pebble named Pip lives here and keeps an eye on things. Quiet to look at, and
 * every piece answers when touched.
 */
export function AlcoveTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const isLong = basics.name.length > LONG_NAME;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  const sections = getVisibleSections(content).filter((id) => id !== 'about');

  return (
    <div className="@container min-h-full">
      <Sunlight
        isStill={ui.isEditing}
        style={getThemeStyle(theme, 'light')}
        className={`min-h-full overflow-x-clip bg-(--wall) font-sans antialiased selection:bg-[color-mix(in_oklch,var(--t-accent)_50%,transparent)] ${INK}`}
      >
        <div className="mx-auto max-w-[70rem] px-6 pt-6 pb-24 @3xl:px-12 @3xl:pt-8 @3xl:pb-36">
          <div className="flex items-end justify-between gap-6">
            <p className={`pb-1 text-[0.95rem] ${MUTED}`}>
              <ui.Text
                as="span"
                path="basics.availability"
                value={basics.availability}
                label="Availability"
                placeholder="Open to new work"
                className="block font-medium text-[oklch(0.27_0.025_50)]"
              />
              <ui.Text
                as="span"
                path="basics.location"
                value={basics.location}
                label="Location"
                placeholder="Your city"
                className="block"
              />
            </p>
            {ui.isEditing ? null : <SunArc />}
          </div>

          <header className="grid items-center gap-x-16 gap-y-12 pt-12 @3xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @3xl:pt-14">
            <div>
              <ui.Text
                as="h1"
                path="basics.name"
                value={basics.name}
                label="Name"
                placeholder="Your name"
                className={`${isLong ? 'text-[clamp(2.25rem,6.5cqi,4.25rem)]' : 'text-[clamp(3.25rem,11cqi,7rem)]'} leading-[0.92] text-balance [overflow-wrap:anywhere] ${TITLE}`}
              />
              <ui.Text
                as="p"
                path="basics.role"
                value={basics.role}
                label="Role"
                placeholder="Your role"
                className={`mt-5 text-xl ${MUTED}`}
              />
              <ui.Text
                as="p"
                path="basics.headline"
                value={basics.headline.text}
                label="Headline"
                placeholder="One sentence about what you do"
                className="mt-9 max-w-xl font-alcove text-[clamp(1.5rem,3.4cqi,2.1rem)] leading-tight font-medium tracking-[-0.015em] text-balance"
              />
              {isAboutVisible ? (
                <ui.Text
                  as="p"
                  path="basics.bio"
                  value={basics.bio.text}
                  label="About you"
                  placeholder="A short paragraph about you and how you work"
                  isMultiline
                  className={`mt-5 max-w-xl text-lg leading-relaxed text-pretty ${MUTED}`}
                />
              ) : null}
            </div>
            <Diorama
              index={0}
              isStill={ui.isEditing}
              className="mx-auto aspect-[4/5] w-full max-w-[24rem] @3xl:max-w-none"
            >
              <Pip isStill={ui.isEditing} className="absolute bottom-[7%] left-[22%] z-10" />
            </Diorama>
          </header>

          {sections.map((sectionId) => (
            <AlcoveSection key={sectionId} id={sectionId} title={TITLES[sectionId]}>
              {renderSection(sectionId, content, ui)}
            </AlcoveSection>
          ))}
        </div>
      </Sunlight>
    </div>
  );
}

function renderSection(sectionId: keyof typeof TITLES, content: PortfolioContent, ui: TemplateUi): ReactNode {
  switch (sectionId) {
    case 'projects':
      return (
        <>
          <Rooms items={buildRooms(content, ui)} isEditing={ui.isEditing} />
          <ui.AddItem list="projects" label="Add project" className="mt-10" />
        </>
      );
    case 'experience':
      return <Steps content={content} ui={ui} />;
    case 'skills':
      return <Keys content={content} ui={ui} />;
    case 'education':
      return <Plaques content={content} ui={ui} />;
    case 'contact':
      return <ContactWall content={content} ui={ui} />;
  }
}

function buildRooms(content: PortfolioContent, ui: TemplateUi): Room[] {
  return content.projects.map((project, index) => {
    const path = `projects.${index}`;
    return {
      anchorId: toAnchorId('work', project.id),
      head: ui.isEditing ? (
        <ui.Text
          path={`${path}.title`}
          value={project.title.text}
          label="Project title"
          placeholder="Project title"
        />
      ) : (
        project.title.text.trim() || 'Untitled project'
      ),
      note: (
        <span className="flex flex-wrap gap-x-3">
          <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
          <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
        </span>
      ),
      body: <ProjectStory ui={ui} project={project} index={index} />,
      actions: <ui.ItemActions list="projects" index={index} label="project" />,
    };
  });
}
