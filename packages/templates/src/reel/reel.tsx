import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { getThemeStyle } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { placeClips } from './clips';
import { ContactPanel, EducationPanel, IntroPanel, SkillsPanel } from './panels';
import { ReelShell } from './reel-shell';
import { type ClipSource, planReel } from './plan';
import { DISPLAY, MONO, MUTED, SURFACE } from './style';
import { ProjectPanel, RolePanel } from './work-panels';

/**
 * Reel: the portfolio as an edit. Every part of it is a clip on a timeline (story, work, roles,
 * and skills as an audio track). Each clip lasts as long as it takes to read, unless the owner
 * set its length (see `plan.ts`). Visitors scrub the playhead, click a clip, or press Play and let it
 * run at reading pace. The viewer cuts between clips with a wipe.
 *
 * Under 56rem wide the edit reads top to bottom, with a strip pinned at the top that lights up
 * the clip you are on. Every clip is server markup, so all of it is in the page either way.
 */
export function ReelTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  // The headline is the page's title. Without one, the name is.
  const hasHeadline = ui.isEditing || basics.headline.text.trim() !== '';
  const { clips, total } = placeClips(
    planReel(content, theme).map((plan) => ({ ...plan, panel: panelFor(plan.source, content, ui) })),
  );
  return (
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'dark')}
        className={`${SURFACE} flex min-h-full flex-col font-sans wrap-break-word antialiased`}
      >
        <ReelShell
          clips={clips}
          total={total}
          isEditing={ui.isEditing}
          owner={
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1 wrap-anywhere">
              <ui.Text
                as={hasHeadline ? 'span' : 'h1'}
                path="basics.name"
                value={basics.name}
                label="Name"
                placeholder="Your name"
                className={`${DISPLAY} text-xl`}
              />
              <ui.Text
                path="basics.role"
                value={basics.role}
                label="Role"
                placeholder="Your role"
                className={`${MONO} ${MUTED}`}
              />
            </div>
          }
          availability={
            ui.isEditing || basics.availability.trim() ? (
              <ui.Text
                path="basics.availability"
                value={basics.availability}
                label="Availability"
                placeholder="Open to new work"
              />
            ) : null
          }
          extras={
            ui.isEditing ? (
              <div className="flex flex-wrap gap-2 px-5 py-6 @4xl:px-0">
                <ui.AddItem list="projects" label="Add project" />
                <ui.AddItem list="experience" label="Add role" />
              </div>
            ) : null
          }
        />
      </div>
    </div>
  );
}

/** The panel the viewer shows for each planned clip. */
function panelFor(source: ClipSource, content: PortfolioContent, ui: TemplateUi): ReactNode {
  switch (source.kind) {
    case 'intro':
      return <IntroPanel content={content} ui={ui} />;
    case 'project': {
      const project = content.projects[source.index];
      return project ? <ProjectPanel ui={ui} project={project} index={source.index} /> : null;
    }
    case 'role': {
      const job = content.experience[source.index];
      return job ? <RolePanel ui={ui} job={job} index={source.index} /> : null;
    }
    case 'skills':
      return <SkillsPanel content={content} ui={ui} />;
    case 'education':
      return <EducationPanel content={content} ui={ui} />;
    case 'contact':
      return <ContactPanel content={content} ui={ui} />;
  }
}
