import type { PortfolioContent } from '@folix/schema';

import { getThemeStyle } from '../theme-style';
import { getVisibleSections, isBetween, toAnchorId, toIndexLabel } from '../parts';
import type { TemplateProps, TemplateUi } from '../types';
import { SignatureStroke } from './flourish';
import { InkCursor } from './ink-cursor';
import { type InkProject, ProjectList } from './project-list';
import { ContactBlock, EducationList, ExperienceList, InkSection, ProjectBody, SkillsList } from './sections';
import { SkillMarquee } from './skill-marquee';
import { CAPS, FAINT, MUTED, PAPER, SERIF } from './style';
import { fitLongestWord } from '../fit-name';
import { type CSSProperties, type ReactNode } from 'react';

const TITLES = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Write to me',
} as const;

/**
 * Ink: a single page of warm paper, set in a text serif, short enough to read in a minute.
 * The name is signed with a stroke in the accent, hairlines draw themselves in, projects open
 * in place, and the cursor is a drop of ink that names what a click will do. Near the end,
 * a margin to doodle in. Quiet by design: every effect is small, and none hides content.
 */
export function InkTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  const sections = getVisibleSections(content).filter((id) => id !== 'about');
  const skillWords = content.skills.flatMap((group) => group.items).filter((word) => word.trim() !== '');

  return (
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'light')}
        className={`${PAPER} relative min-h-full font-sans wrap-break-word antialiased selection:bg-[color-mix(in_oklch,var(--t-accent)_45%,transparent)] [&[data-ink-cursor]]:cursor-none [&[data-ink-cursor]_*:not(input,textarea)]:cursor-none`}
      >
        {ui.isEditing ? null : <InkCursor />}
        <div className="mx-auto max-w-[42rem] px-6 pt-14 pb-20 @3xl:pt-24">
          <header>
            <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${CAPS} ${FAINT}`}>
              {ui.isEditing || basics.availability.trim() ? (
                <span aria-hidden="true" className="relative flex size-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-(--t-accent) motion-reduce:hidden" />
                  <span className="relative size-1.5 rounded-full bg-(--t-accent)" />
                </span>
              ) : null}
              <ui.Text
                path="basics.availability"
                value={basics.availability}
                label="Availability"
                placeholder="Open to new work"
              />
              {isBetween(ui, basics.availability, basics.location) ? <span aria-hidden="true">/</span> : null}
              <ui.Text
                path="basics.location"
                value={basics.location}
                label="Location"
                placeholder="Your city"
              />
            </p>
            <h1
              style={{ '--fit': fitLongestWord(basics.name, 0.72, 84, 38) } as CSSProperties}
              className="relative mt-8 w-fit max-w-full"
            >
              <ui.Text
                path="basics.name"
                value={basics.name}
                label="Name"
                placeholder="Your name"
                className={`${SERIF} block text-[length:min(var(--fit),clamp(2.8rem,9cqi,4.5rem))] leading-none font-normal tracking-[-0.02em] italic`}
              />
              <SignatureStroke />
            </h1>
            <ui.Text
              as="p"
              path="basics.role"
              value={basics.role}
              label="Role"
              placeholder="Your role"
              className={`mt-7 ${CAPS} ${MUTED}`}
            />
            <ui.Text
              as="p"
              path="basics.headline"
              value={basics.headline.text}
              label="Headline"
              placeholder="One sentence about what you do"
              className={`mt-5 ${SERIF} text-[clamp(1.35rem,3.6cqi,1.75rem)] leading-snug text-balance`}
            />
            {isAboutVisible ? (
              <ui.Text
                as="p"
                path="basics.bio"
                value={basics.bio.text}
                label="About you"
                placeholder="A short paragraph about you and how you work"
                className={`mt-5 leading-relaxed ${MUTED}`}
              />
            ) : null}
          </header>

          {sections.map((sectionId, index) => (
            <div key={sectionId}>
              {sectionId === 'contact' && !ui.isEditing && sections.includes('skills') ? (
                <div className="-mx-6 mt-16">
                  <SkillMarquee words={skillWords} />
                </div>
              ) : null}
              <InkSection id={sectionId} mark={index + 1} title={TITLES[sectionId]}>
                {renderSection(sectionId, content, ui)}
              </InkSection>
            </div>
          ))}

          <footer className={`mt-20 flex items-center justify-center gap-3 ${SERIF} text-sm italic ${FAINT}`}>
            <span aria-hidden="true" className="size-1 rounded-full bg-current" />
            fin.
            <span aria-hidden="true" className="size-1 rounded-full bg-current" />
          </footer>
        </div>
      </div>
    </div>
  );
}

function renderSection(
  sectionId: Exclude<ReturnType<typeof getVisibleSections>[number], 'about'>,
  content: PortfolioContent,
  ui: TemplateUi,
): ReactNode {
  switch (sectionId) {
    case 'projects':
      return (
        <>
          <ProjectList items={buildProjects(content, ui)} isEditing={ui.isEditing} />
          <ui.AddItem list="projects" label="Add project" className="mt-4" />
        </>
      );
    case 'experience':
      return <ExperienceList content={content} ui={ui} />;
    case 'skills':
      return <SkillsList content={content} ui={ui} />;
    case 'education':
      return <EducationList content={content} ui={ui} />;
    case 'contact':
      return <ContactBlock content={content} ui={ui} />;
  }
}

function buildProjects(content: PortfolioContent, ui: TemplateUi): InkProject[] {
  return content.projects.map((project, index) => {
    const path = `projects.${index}`;
    return {
      anchorId: toAnchorId('work', project.id),
      number: toIndexLabel(index),
      title: project.title.text.trim() || 'Untitled project',
      year: project.year,
      head: (
        <p className="flex items-baseline gap-4">
          <span className={`w-6 shrink-0 text-xs tabular-nums ${FAINT}`}>{toIndexLabel(index)}</span>
          <ui.Text
            path={`${path}.title`}
            value={project.title.text}
            label="Project title"
            placeholder="Project title"
            className={`${SERIF} flex-1 text-[1.45rem] leading-snug`}
          />
          <ui.Text
            path={`${path}.year`}
            value={project.year}
            label="Year"
            placeholder="Year"
            className={`text-xs tabular-nums ${FAINT}`}
          />
        </p>
      ),
      body: <ProjectBody ui={ui} project={project} index={index} />,
      actions: <ui.ItemActions list="projects" index={index} label="project" />,
    };
  });
}
