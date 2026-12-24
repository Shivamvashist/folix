import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { ACCENTS } from '../accents';
import { getVisibleSections, toAnchorId } from '../parts';
import { getThemeStyle } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { DepthGauge } from './depth-gauge';
import { FloatingName } from './floating-name';
import { Pads } from './pads';
import { Crossing, PondSection, ProjectPanel, Schools, Shore, Skills } from './sections';
import { FOCUS, INK, MUTED, SERIF, SHALLOW, WATER } from './style';
import { FeedButton, Water } from './water';

const TITLES = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Say hello',
} as const;

/** A name longer than this is set smaller, so it does not fill the first screen. */
const LONG_NAME = 22;

/**
 * Pond: a page afloat on still water. Koi swim underneath, each with its shadow on the floor
 * below, and come for crumbs when the water is tapped. Projects are lily pads that flower when
 * chosen, roles are stepping stones, skills drift apart around the pointer, and the way to get
 * in touch is a fishing float. The water gets deeper as the page goes down.
 */
export function PondTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const isLong = basics.name.length > LONG_NAME;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  const sections = getVisibleSections(content).filter((id) => id !== 'about');

  return (
    <div className="@container min-h-full">
      <Water
        accent={ACCENTS[theme.accent].solid}
        isStill={ui.isEditing}
        style={{ ...getThemeStyle(theme, 'light'), background: WATER }}
        className={`relative min-h-full overflow-x-clip font-sans antialiased selection:bg-[color-mix(in_oklch,var(--t-accent)_55%,transparent)] ${INK}`}
      >
        {ui.isEditing ? null : <DepthGauge stops={sections.map((id) => ({ id, title: TITLES[id] }))} />}
        <div className="relative z-10 mx-auto max-w-[62rem] px-6 pb-24 @3xl:px-10 @3xl:pb-36">
          <header className="flex min-h-[40rem] flex-col items-center justify-center pt-20 pb-6 text-center @3xl:min-h-[46rem]">
            <p className={`flex flex-wrap justify-center gap-x-4 ${MUTED}`}>
              <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
              <ui.Text
                path="basics.location"
                value={basics.location}
                label="Location"
                placeholder="Your city"
              />
            </p>
            <h1
              className={`mt-6 max-w-full ${isLong ? 'text-[clamp(2.4rem,7cqi,5rem)]' : 'text-[clamp(3.5rem,14cqi,9.5rem)]'} leading-[0.95] tracking-[-0.035em] text-balance [text-shadow:0.09em_0.17em_0.09em_oklch(0.42_0.06_210/0.17)] ${SERIF}`}
            >
              {ui.isEditing ? (
                <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
              ) : (
                <FloatingName name={basics.name} />
              )}
            </h1>
            <ui.Text
              as="p"
              path="basics.headline"
              value={basics.headline.text}
              label="Headline"
              placeholder="One sentence about what you do"
              className={`mt-9 max-w-2xl text-[clamp(1.4rem,3.2cqi,2rem)] leading-snug text-balance ${SERIF}`}
            />
            {isAboutVisible ? (
              <ui.Text
                as="p"
                path="basics.bio"
                value={basics.bio.text}
                label="About you"
                placeholder="A short paragraph about you and how you work"
                isMultiline
                className={`mt-5 max-w-xl leading-relaxed text-pretty @3xl:text-lg ${MUTED}`}
              />
            ) : null}
            <ui.Text
              as="p"
              path="basics.availability"
              value={basics.availability}
              label="Availability"
              placeholder="Open to new work"
              className={`mt-9 rounded-full px-5 py-2 text-[0.95rem] ${SHALLOW}`}
            />
            {ui.isEditing ? null : (
              <FeedButton
                className={`mt-4 rounded px-2 py-1 text-sm underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current motion-reduce:hidden ${MUTED} ${FOCUS}`}
              />
            )}
          </header>

          {sections.map((sectionId) => (
            <PondSection key={sectionId} id={sectionId} title={TITLES[sectionId]}>
              {renderSection(sectionId, content, ui)}
            </PondSection>
          ))}
        </div>
      </Water>
    </div>
  );
}

function renderSection(sectionId: keyof typeof TITLES, content: PortfolioContent, ui: TemplateUi): ReactNode {
  switch (sectionId) {
    case 'projects':
      return ui.isEditing ? (
        <EditablePanels content={content} ui={ui} />
      ) : (
        <Pads
          items={content.projects.map((project, index) => ({
            anchorId: toAnchorId('work', project.id),
            title: project.title.text.trim() || 'Untitled project',
            year: project.year,
            panel: <ProjectPanel ui={ui} project={project} index={index} />,
          }))}
        />
      );
    case 'experience':
      return <Crossing content={content} ui={ui} />;
    case 'skills':
      return <Skills content={content} ui={ui} />;
    case 'education':
      return <Schools content={content} ui={ui} />;
    case 'contact':
      return <Shore content={content} ui={ui} />;
  }
}

/** While editing there are no pads to pick from: every project is open, one under the other. */
function EditablePanels({ content, ui }: { content: PortfolioContent; ui: TemplateUi }) {
  return (
    <>
      <ol className="space-y-6">
        {content.projects.map((project, index) => (
          <li
            key={project.id}
            className={`group relative mx-auto max-w-3xl rounded-[2.25rem] p-7 @3xl:p-12 ${SHALLOW}`}
          >
            <ui.ItemActions list="projects" index={index} label="project" />
            <ProjectPanel ui={ui} project={project} index={index} />
          </li>
        ))}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="mt-6" />
    </>
  );
}
