import type { PortfolioContent, SectionId } from '@folix/schema';
import type { ReactNode } from 'react';

import { getThemeStyle } from '../theme-style';
import { ScrambleText } from '../index-template/scramble-text';
import { getVisibleSections, toAnchorId } from '../parts';
import type { TemplateProps, TemplateUi } from '../types';
import { Backdrop } from './backdrop';
import { Panel } from './hud';
import { type Mission, MissionBoard } from './mission-board';
import { Comms, MissionDetail, ServiceRecord, Training } from './panels';
import { Radar } from './radar';
import { DISPLAY, FAINT, GLOW, HUD, LINE, MUTED, SPACE, toCode } from './style';
import { Readouts, SignalBars, UtcClock } from './telemetry';

type Section = Exclude<SectionId, 'about'>;

const PANELS: Record<Section, { title: string; span: string }> = {
  projects: { title: 'Missions', span: '@4xl:col-span-4' },
  skills: { title: 'Capabilities', span: '@4xl:col-span-2' },
  experience: { title: 'Service record', span: '@4xl:col-span-3' },
  education: { title: 'Training', span: '@4xl:col-span-3' },
  contact: { title: 'Comms', span: '@4xl:col-span-6' },
};

/**
 * Nova: a mission console in deep space. A status bar with a live clock, then a grid of glass
 * HUD panels that power on as they arrive: a profile with counters, missions that open as a
 * holographic debrief, a radar of skills, a service record and a comms panel. Light by
 * design: the whole backdrop is gradients, and every motion is a transform or an opacity.
 */
export function NovaTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  const sections = getVisibleSections(content).filter((id): id is Section => id !== 'about');
  const counts = countShown(content, sections).filter(({ value }) => ui.isEditing || value > 0);

  return (
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'dark')}
        className={`${SPACE} relative min-h-full overflow-hidden font-sans antialiased selection:bg-(--t-accent) selection:text-(--t-on-accent)`}
      >
        <Backdrop />
        <div className="relative mx-auto max-w-[76rem] px-4 pb-24 @2xl:px-8">
          <header
            className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-4 ${LINE} ${HUD} ${MUTED}`}
          >
            <p className="flex items-center gap-3">
              <span className={`${DISPLAY} text-sm font-bold tracking-[0.3em] ${GLOW}`}>NOVA</span>
              <span aria-hidden="true" className={FAINT}>
                //
              </span>
              <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
            </p>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span className="flex items-center gap-2">
                <span className={FAINT}>Sector</span>
                <ui.Text
                  path="basics.location"
                  value={basics.location}
                  label="Location"
                  placeholder="Your city"
                />
              </span>
              <span className="flex items-center gap-2">
                <SignalBars />
                <ui.Text
                  path="basics.availability"
                  value={basics.availability}
                  label="Availability"
                  placeholder="Open to new work"
                />
              </span>
              <span className={`hidden @3xl:inline ${FAINT}`}>
                <UtcClock />
              </span>
            </p>
          </header>

          <div className="mt-6 grid grid-flow-row-dense gap-4 @4xl:grid-cols-6">
            <Panel
              id="profile"
              title="Profile"
              code="ID-00"
              order={0}
              isEditing={ui.isEditing}
              className="@4xl:col-span-6"
            >
              <div className="grid gap-8 @4xl:grid-cols-[1.6fr_1fr] @4xl:items-end">
                <div>
                  <p className={`${HUD} ${FAINT}`}>
                    <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
                  </p>
                  {ui.isEditing ? (
                    <ui.Text
                      as="h1"
                      path="basics.headline"
                      value={basics.headline.text}
                      label="Headline"
                      placeholder="One sentence about what you do"
                      className={`${DISPLAY} mt-3 text-[clamp(2rem,5.4cqi,3.6rem)] leading-[1.02] font-semibold text-balance`}
                    />
                  ) : (
                    <ScrambleText
                      as="h1"
                      text={basics.headline.text}
                      className={`${DISPLAY} mt-3 text-[clamp(2rem,5.4cqi,3.6rem)] leading-[1.02] font-semibold text-balance`}
                    />
                  )}
                  {isAboutVisible ? (
                    <ui.Text
                      as="p"
                      path="basics.bio"
                      value={basics.bio.text}
                      label="About you"
                      placeholder="A short paragraph about you and how you work"
                      isMultiline
                      className={`mt-5 max-w-2xl leading-relaxed ${MUTED}`}
                    />
                  ) : null}
                </div>
                {counts.length > 0 ? <Readouts items={counts} /> : null}
              </div>
            </Panel>

            {sections.map((sectionId, index) => (
              <Panel
                key={sectionId}
                id={sectionId}
                title={PANELS[sectionId].title}
                code={`SYS-${String(index + 1).padStart(2, '0')}`}
                order={index + 1}
                isEditing={ui.isEditing}
                className={PANELS[sectionId].span}
              >
                {renderSection(sectionId, content, ui)}
              </Panel>
            ))}
          </div>

          <p className={`mt-10 text-center ${HUD} ${FAINT}`}>End of transmission</p>
        </div>
      </div>
    </div>
  );
}

/** The counters in the profile panel. Only for what the page shows, never for a hidden section. */
function countShown(content: PortfolioContent, sections: readonly Section[]) {
  const skills = content.skills.reduce((sum, group) => sum + group.items.length, 0);
  return [
    { section: 'projects' as const, label: 'Missions', value: content.projects.length },
    { section: 'experience' as const, label: 'Roles', value: content.experience.length },
    { section: 'skills' as const, label: 'Skills', value: skills },
  ].filter(({ section }) => sections.includes(section));
}

function renderSection(sectionId: Section, content: PortfolioContent, ui: TemplateUi): ReactNode {
  switch (sectionId) {
    case 'projects':
      return (
        <>
          <MissionBoard missions={buildMissions(content, ui)} isEditing={ui.isEditing} />
          <ui.AddItem list="projects" label="Add project" className="mt-4" />
        </>
      );
    case 'skills':
      return <Capabilities content={content} ui={ui} />;
    case 'experience':
      return <ServiceRecord content={content} ui={ui} />;
    case 'education':
      return <Training content={content} ui={ui} />;
    case 'contact':
      return <Comms content={content} ui={ui} />;
  }
}

function Capabilities({ content, ui }: { content: PortfolioContent; ui: TemplateUi }) {
  return (
    <div>
      <Radar blips={content.skills.map((group) => ({ label: group.group, size: group.items.length }))} />
      <dl className="mt-6 space-y-4">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="div"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`${HUD} ${GLOW}`}
            />
            <ui.Text
              as="dd"
              path={`skills.${index}.items`}
              value={group.items.join(ui.isEditing ? ', ' : ' · ')}
              label="Skills, separated by commas"
              placeholder="Skills, separated by commas"
              className={`mt-1 text-sm leading-relaxed ${MUTED}`}
            />
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-4" />
    </div>
  );
}

function buildMissions(content: PortfolioContent, ui: TemplateUi): Mission[] {
  return content.projects.map((project, index) => {
    const path = `projects.${index}`;
    return {
      anchorId: toAnchorId('work', project.id),
      code: toCode('M', index),
      title: project.title.text.trim() || 'Untitled mission',
      year: project.year,
      brief: project.highlights.find((point) => point.text.trim() !== '')?.text ?? '',
      head: (
        <div>
          <p className={`flex flex-wrap gap-x-3 ${HUD} ${FAINT}`}>
            <span>{toCode('M', index)}</span>
            <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
            <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
          </p>
          <ui.Text
            as="h3"
            path={`${path}.title`}
            value={project.title.text}
            label="Project title"
            placeholder="Project title"
            className={`${DISPLAY} mt-1 text-xl font-semibold`}
          />
        </div>
      ),
      detail: <MissionDetail ui={ui} project={project} index={index} />,
      actions: <ui.ItemActions list="projects" index={index} label="project" />,
    };
  });
}
