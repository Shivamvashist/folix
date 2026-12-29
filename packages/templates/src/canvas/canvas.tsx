import type { CSSProperties, ReactNode } from 'react';

import { getThemeStyle } from '../theme-style';
import { getVisibleSections, toIndexLabel } from '../parts';
import type { TemplateProps } from '../types';
import { AboutFrame, AddFrame, ContactFrame, EducationFrame, IntroFrame, SkillsFrame } from './frames';
import { estimateText, type PlannedFrame, planColumns } from './layout';
import { CanvasStage } from './stage';
import { ExperienceFrame, ProjectFrame } from './work-frames';
import { SURFACE } from './style';

/**
 * Canvas: the portfolio as a working design canvas. Frames float on a dark dotted board; the
 * visitor drags, scrolls and zooms around it, picks frames from a layers panel or a minimap, and
 * a cursor with the owner's name drifts between frames as if they were in the file too. It opens
 * on the whole board, then glides in to the intro.
 *
 * Under 48rem wide it stops being a canvas and the same frames read as a list. Every frame is
 * plain server markup, so all of it is in the page for search engines either way.
 */
export function CanvasTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const frames: PlannedFrame[] = [
    { key: 'intro', estimate: 560, node: <IntroFrame content={content} ui={ui} /> },
  ];
  const labels: { id: string; label: string }[] = [{ id: 'intro', label: 'Intro' }];

  for (const sectionId of getVisibleSections(content)) {
    if (sectionId === 'about') {
      frames.push({
        key: 'about',
        estimate: 150 + estimateText(content.basics.bio.text, 420, 32),
        node: <AboutFrame content={content} ui={ui} />,
      });
      labels.push({ id: 'about', label: 'About' });
    } else if (sectionId === 'projects') {
      content.projects.forEach((project, index) => {
        const points = project.highlights.reduce((total, point) => total + estimateText(point.text, 440), 0);
        const stories = project.subsections.reduce(
          (total, sub) => total + 70 + estimateText(sub.body.text, 420),
          0,
        );
        frames.push({
          key: project.id,
          estimate: 330 + points + stories + (project.url ? 60 : 0),
          node: <ProjectFrame ui={ui} project={project} index={index} />,
        });
        labels.push({
          id: `work-${project.id}`,
          label: `Work / ${toIndexLabel(index)} ${project.title.text}`.trim(),
        });
      });
      if (ui.isEditing)
        frames.push({
          key: 'add-project',
          estimate: 112,
          node: <AddFrame ui={ui} list="projects" label="Add project" />,
        });
    } else if (sectionId === 'experience') {
      const roles = content.experience.reduce(
        (total, job) =>
          total + 110 + job.highlights.reduce((sum, point) => sum + estimateText(point.text, 460), 0),
        0,
      );
      frames.push({
        key: 'experience',
        estimate: 140 + roles,
        node: <ExperienceFrame content={content} ui={ui} />,
      });
      labels.push({ id: 'experience', label: 'Experience' });
    } else if (sectionId === 'skills') {
      frames.push({
        key: 'skills',
        estimate: 60 + Math.ceil(content.skills.length / 2) * 200,
        node: <SkillsFrame content={content} ui={ui} />,
      });
      labels.push({ id: 'skills', label: 'Skills' });
    } else if (sectionId === 'education') {
      frames.push({
        key: 'education',
        estimate: 100 + content.education.length * 100,
        node: <EducationFrame content={content} ui={ui} />,
      });
      labels.push({ id: 'education', label: 'Education' });
    } else if (sectionId === 'contact') {
      frames.push({ key: 'contact', estimate: 330, node: <ContactFrame content={content} ui={ui} /> });
      labels.push({ id: 'contact', label: 'Contact' });
    }
  }

  return (
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'light')}
        className={`${SURFACE} min-h-full font-sans wrap-break-word antialiased`}
      >
        <CanvasStage frames={labels} ownerName={content.basics.name} isEditing={ui.isEditing}>
          {planColumns(frames).map((column) => (
            <div
              key={column.key}
              style={{ '--offset': `${column.offset}px` } as CSSProperties}
              className="flex flex-col gap-12 @3xl:mt-(--offset) @3xl:gap-24"
            >
              {column.frames.map((frame) => (
                <div key={frame.key} className="contents">
                  {frame.node}
                </div>
              ))}
            </div>
          ))}
        </CanvasStage>
      </div>
    </div>
  );
}
