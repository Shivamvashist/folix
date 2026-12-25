import type { AiText, Experience, PortfolioContent, Project } from '@folix/schema';

import { ProjectLink, toAnchorId, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { FrameLink } from './frame-link';
import type { Frame } from './frames';
import { LINKED, MUTED, SCROLL_TOP, TITLE } from './style';

type WorkProps = {
  content: PortfolioContent;
  ui: TemplateUi;
  /** Every frame on the sheet, so a piece of text can show its number. */
  frames: readonly Frame[];
};

const STACKED = 'grid grid-cols-[1.875rem_minmax(0,1fr)] gap-x-5 @3xl:gap-x-7';

/** Points, each marked by a chip of film that stands up straight when the line is pointed at. */
function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: readonly AiText[] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="space-y-2.5">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3.5 leading-relaxed text-pretty">
              <span
                aria-hidden="true"
                className="mt-[0.62em] h-[0.42em] w-[0.42em] shrink-0 origin-bottom rounded-[1px] bg-(--mark) transition-transform duration-150 ease-out group-hover/point:scale-y-[1.7] motion-reduce:transition-none"
              />
              <ui.Text
                path={`${path}.highlights.${index}`}
                value={item.text}
                label="Point"
                placeholder="What you did, or what changed"
                isMultiline
              />
              <ui.ItemActions
                list={`${path}.highlights`}
                index={index}
                label="point"
                className="group-hover/point:opacity-100"
              />
            </li>
          ))}
        </ul>
      ) : null}
      <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-3" />
    </>
  );
}

function Stack({ ui, path, item }: { ui: TemplateUi; path: string; item: Project | Experience }) {
  if (!ui.isEditing && item.stack.length === 0) return null;
  return (
    <p className={`mt-5 flex flex-wrap gap-x-2 text-[0.95rem] ${MUTED}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={item.stackLabel}
        label="Name of the stack line"
        placeholder="Made with"
        className="font-bold text-(--ink)"
      />
      <ui.Text
        path={`${path}.stack`}
        value={item.stack.join(', ')}
        label="Tools, separated by commas"
        placeholder="Tools, separated by commas"
      />
    </p>
  );
}

type NumberedProps = { ui: TemplateUi; frames: readonly Frame[]; targetId: string };

/** The number of this piece on the sheet, which also copies a link to it. */
function FrameNumber({ ui, frames, targetId }: NumberedProps) {
  const index = frames.findIndex((frame) => frame.targetId === targetId);
  const frame = frames[index];
  if (!frame || ui.isEditing) return <span />;
  return <FrameLink index={index} targetId={targetId} title={frame.title} />;
}

export function Projects({ content, ui, frames }: WorkProps) {
  return (
    <>
      <ol className="space-y-16 @3xl:space-y-20">
        {content.projects.map((project, index) => {
          const path = `projects.${index}`;
          const targetId = toAnchorId('work', project.id);
          return (
            <li
              key={project.id}
              id={targetId}
              data-frame=""
              className={`group relative ${SCROLL_TOP} ${STACKED}`}
            >
              <ui.ItemActions list="projects" index={index} label="project" />
              <FrameNumber ui={ui} frames={frames} targetId={targetId} />
              <div>
                <h3
                  className={`text-[clamp(1.45rem,2.6cqi,2rem)] leading-[1.12] text-balance [overflow-wrap:anywhere] ${TITLE}`}
                >
                  {ui.isEditing ? (
                    <ui.Text
                      path={`${path}.title`}
                      value={project.title.text}
                      label="Project title"
                      placeholder="Project title"
                    />
                  ) : (
                    project.title.text.trim() || 'Untitled project'
                  )}
                </h3>
                <p className={`mt-2 mb-6 flex flex-wrap gap-x-4 ${MUTED}`}>
                  <ui.Text
                    path={`${path}.role`}
                    value={project.role}
                    label="Your role"
                    placeholder="Your role"
                  />
                  <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
                </p>
                <Points ui={ui} path={path} items={project.highlights} />
                {visibleSubsections(ui, project.subsections).map(({ item, index: subIndex }) => (
                  <div key={item.id} className="group/sub relative mt-7">
                    <ui.ItemActions
                      list={`${path}.subsections`}
                      index={subIndex}
                      label="subsection"
                      className="group-hover/sub:opacity-100"
                    />
                    <ui.Text
                      as="p"
                      path={`${path}.subsections.${subIndex}.heading`}
                      value={item.heading}
                      label="Subsection title"
                      placeholder="Subsection title"
                      className="text-lg font-bold tracking-tight"
                    />
                    <ui.Text
                      as="p"
                      path={`${path}.subsections.${subIndex}.body`}
                      value={item.body.text}
                      label="Subsection text"
                      placeholder="Write this part of the story"
                      isMultiline
                      className={`mt-1 leading-relaxed text-pretty ${MUTED}`}
                    />
                  </div>
                ))}
                <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
                <Stack ui={ui} path={path} item={project} />
                <ProjectLink
                  ui={ui}
                  path={`${path}.url`}
                  url={project.url}
                  label="See the project ↗"
                  className={`mt-6 inline-block font-bold ${LINKED}`}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="mt-10" />
    </>
  );
}

export function Roles({ content, ui, frames }: WorkProps) {
  return (
    <>
      <ol className="space-y-14">
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          const targetId = toAnchorId('role', job.id);
          return (
            <li
              key={job.id}
              id={targetId}
              data-frame=""
              className={`group relative ${SCROLL_TOP} ${STACKED}`}
            >
              <ui.ItemActions list="experience" index={index} label="role" />
              <FrameNumber ui={ui} frames={frames} targetId={targetId} />
              <div>
                <h3 className={`text-[clamp(1.25rem,2.1cqi,1.6rem)] leading-[1.15] text-balance ${TITLE}`}>
                  <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                </h3>
                <p className={`mt-1.5 mb-5 flex flex-wrap gap-x-4 ${MUTED}`}>
                  <ui.Text
                    path={`${path}.company`}
                    value={job.company}
                    label="Company"
                    placeholder="Company"
                  />
                  <ui.Text
                    path={`${path}.period`}
                    value={job.period}
                    label="Period"
                    placeholder="2022 to now"
                  />
                </p>
                <Points ui={ui} path={path} items={job.highlights} />
                <Stack ui={ui} path={path} item={job} />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-10" />
    </>
  );
}
