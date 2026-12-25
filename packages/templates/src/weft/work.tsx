import type { AiText, Experience, PortfolioContent, Project } from '@folix/schema';

import { ProjectLink, toAnchorId, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { FOCUS, MUTED, SCROLL_TOP, STITCHED, TITLE } from './style';
import { Tape } from './tape';

/** Points, each held down by one stitch. */
function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: readonly AiText[] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="space-y-3">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-4 leading-relaxed text-pretty">
              <span
                aria-hidden="true"
                className="mt-[0.72em] h-[3px] w-3.5 shrink-0 rounded-full bg-(--t-accent-text) transition-transform duration-200 ease-out group-hover/point:scale-x-150 motion-reduce:transition-none"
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
    <p className={`mt-6 flex flex-wrap gap-x-2 text-[0.95rem] ${MUTED}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={item.stackLabel}
        label="Name of the stack line"
        placeholder="Made with"
        className="font-medium text-[oklch(0.25_0.03_265)]"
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

/** Everything about a project below its title. In the editor that includes the tools line. */
export function ProjectStory({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <>
      <p className={`mt-5 flex flex-wrap gap-x-4 ${MUTED}`}>
        <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
        <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
      </p>
      <div className="mt-7">
        <Points ui={ui} path={path} items={project.highlights} />
      </div>
      {visibleSubsections(ui, project.subsections).map(({ item, index: subIndex }) => (
        <div key={item.id} className="group/sub relative mt-8">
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
            className="text-lg font-semibold tracking-tight"
          />
          <ui.Text
            as="p"
            path={`${path}.subsections.${subIndex}.body`}
            value={item.body.text}
            label="Subsection text"
            placeholder="Write this part of the story"
            isMultiline
            className={`mt-1.5 leading-relaxed text-pretty ${MUTED}`}
          />
        </div>
      ))}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
      {ui.isEditing ? <Stack ui={ui} path={path} item={project} /> : null}
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="See the project ↗"
        className={`mt-8 inline-block font-medium ${STITCHED} ${FOCUS}`}
      />
    </>
  );
}

/** Roles along a tape measure. Resting on one slides a marker out to it. */
export function Roles({ content, ui }: { content: PortfolioContent; ui: TemplateUi }) {
  return (
    <>
      <Tape isStill={ui.isEditing}>
        <ol className="space-y-16 pt-6 pb-10 pl-13 @3xl:space-y-24 @3xl:pt-8 @3xl:pl-24">
          {content.experience.map((job, index) => {
            const path = `experience.${index}`;
            return (
              <li
                key={job.id}
                id={toAnchorId('role', job.id)}
                className={`group relative grid gap-x-12 gap-y-5 @4xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] ${SCROLL_TOP}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute top-2.5 -left-13 h-[3px] w-7 origin-left scale-x-0 bg-[oklch(0.25_0.03_265)] transition-transform duration-250 ease-out group-hover:scale-x-[1.45] motion-reduce:transition-none @3xl:top-4 @3xl:-left-24 @3xl:w-12"
                />
                <ui.ItemActions list="experience" index={index} label="role" />
                <div>
                  <ui.Text
                    as="p"
                    path={`${path}.period`}
                    value={job.period}
                    label="Period"
                    placeholder="2022 to now"
                    className={MUTED}
                  />
                  <h3
                    className={`mt-1.5 text-[clamp(1.3rem,2.2cqi,1.75rem)] leading-tight text-balance ${TITLE}`}
                  >
                    <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                  </h3>
                  <ui.Text
                    as="p"
                    path={`${path}.company`}
                    value={job.company}
                    label="Company"
                    placeholder="Company"
                    className="mt-1.5 text-lg"
                  />
                </div>
                <div>
                  <Points ui={ui} path={path} items={job.highlights} />
                  <Stack ui={ui} path={path} item={job} />
                </div>
              </li>
            );
          })}
        </ol>
      </Tape>
      <ui.AddItem list="experience" label="Add role" className="mt-8" />
    </>
  );
}
