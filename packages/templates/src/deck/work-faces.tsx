import type { Experience, Project } from '@folix/schema';

import { ProjectLink, toItemKey, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { LINE, MONO, MUTED, SERIF } from './style';

/** The project and role cards: a title, a tools line as small tabs, points, and the story. */

function Stack({ ui, path, label, items }: { ui: TemplateUi; path: string; label: string; items: string[] }) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Stack"
        className={`${MONO} ${MUTED}`}
      />
      {ui.isEditing ? (
        <ui.Text
          path={`${path}.stack`}
          value={items.join(', ')}
          label="Tools, separated by commas"
          placeholder="Tools, separated by commas"
          className="text-sm"
        />
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((item, at) => (
            <li
              key={toItemKey(item, at)}
              className="rounded-md bg-(--t-accent)/35 px-2 py-0.5 text-[0.8rem] font-medium"
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Points({
  ui,
  path,
  items,
  glyph,
}: {
  ui: TemplateUi;
  path: string;
  items: Project['highlights'];
  glyph: string;
}) {
  const points = visiblePoints(ui, items);
  return (
    <div className="mt-7">
      {points.length > 0 ? (
        <ul className="space-y-3">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative grid grid-cols-[1.4rem_1fr] leading-relaxed">
              <span aria-hidden="true" className="pt-[0.2rem] text-xs text-(--t-accent-text)">
                {glyph}
              </span>
              <ui.Text
                path={`${path}.highlights.${index}`}
                value={item.text}
                label="Point"
                placeholder="What you did, or what changed"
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
    </div>
  );
}

function Story({ ui, path, project }: { ui: TemplateUi; path: string; project: Project }) {
  const shown = visibleSubsections(ui, project.subsections);
  if (!ui.isEditing && shown.length === 0) return null;
  return (
    <div className="mt-8">
      {shown.map(({ item, index }) => (
        <section key={item.id} className={`group/sub relative border-t border-dashed py-4 ${LINE}`}>
          <ui.ItemActions
            list={`${path}.subsections`}
            index={index}
            label="subsection"
            className="group-hover/sub:opacity-100"
          />
          <ui.Text
            as="h3"
            path={`${path}.subsections.${index}.heading`}
            value={item.heading}
            label="Subsection title"
            placeholder="Subsection title"
            className={`${MONO} ${MUTED}`}
          />
          <ui.Text
            as="p"
            path={`${path}.subsections.${index}.body`}
            value={item.body.text}
            label="Subsection text"
            placeholder="Write this part of the story"
            className="mt-2 leading-relaxed"
          />
        </section>
      ))}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-2" />
    </div>
  );
}

export function ProjectFace({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <div>
      <p className={`flex flex-wrap gap-x-3 ${MONO} ${MUTED}`}>
        <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
        <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
      </p>
      <ui.Text
        as="h2"
        path={`${path}.title`}
        value={project.title.text}
        label="Project title"
        placeholder="Project title"
        className={`mt-2 ${SERIF} text-[clamp(2rem,5.4cqi,3.1rem)] leading-[1.04] text-balance`}
      />
      <Stack ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      <Points ui={ui} path={path} items={project.highlights} glyph="◆" />
      <Story ui={ui} path={path} project={project} />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="See it live ↗"
        className="mt-6 inline-flex h-10 items-center rounded-full bg-(--t-accent) px-4 text-sm font-semibold text-(--t-on-accent) transition-transform hover:-translate-y-0.5"
      />
    </div>
  );
}

export function RoleFace({ ui, job, index }: { ui: TemplateUi; job: Experience; index: number }) {
  const path = `experience.${index}`;
  return (
    <div>
      <ui.Text
        as="p"
        path={`${path}.period`}
        value={job.period}
        label="Period"
        placeholder="2022 to now"
        className={`${MONO} ${MUTED}`}
      />
      <h2 className={`mt-2 ${SERIF} text-[clamp(2rem,5.4cqi,3.1rem)] leading-[1.04] text-balance`}>
        <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
      </h2>
      <p className="mt-1 text-lg">
        {ui.isEditing || job.company.trim() ? <span className={MUTED}>at </span> : null}
        <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
      </p>
      <Stack ui={ui} path={path} label={job.stackLabel} items={job.stack} />
      <Points ui={ui} path={path} items={job.highlights} glyph="●" />
    </div>
  );
}
