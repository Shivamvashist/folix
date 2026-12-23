import type { Experience, Project } from '@folix/schema';
import type { ReactNode } from 'react';

import { ProjectLink, toIndexLabel, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { FAINT, LINE, MONO, MUTED, TITLE } from './style';

/**
 * What the viewer shows for a project or a role. The facts sit in a credits block (label on
 * the left, value on the right, like the end of a film), the points read as a shot list, and a
 * project's own subsections are its scenes.
 */

function CreditRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className={`text-right ${MONO} ${FAINT} pt-[0.35rem]`}>{label}</dt>
      <dd className="min-w-0 text-lg">{children}</dd>
    </div>
  );
}

function Credits({ children }: { children: ReactNode }) {
  return <dl className="mt-8 grid grid-cols-[minmax(5rem,auto)_1fr] gap-x-5 gap-y-2.5">{children}</dl>;
}

function StackCredit({
  ui,
  path,
  label,
  items,
}: {
  ui: TemplateUi;
  path: string;
  label: string;
  items: string[];
}) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <CreditRow
      label={
        <ui.Text
          path={`${path}.stackLabel`}
          value={label}
          label="Name of the stack line"
          placeholder="Stack"
        />
      }
    >
      <ui.Text
        path={`${path}.stack`}
        value={items.join(ui.isEditing ? ', ' : ' · ')}
        label="Tools, separated by commas"
        placeholder="Tools, separated by commas"
      />
    </CreditRow>
  );
}

export function ShotList({
  ui,
  path,
  items,
}: {
  ui: TemplateUi;
  path: string;
  items: Project['highlights'];
}) {
  const points = visiblePoints(ui, items);
  return (
    <div className="mt-10 max-w-3xl">
      {points.length > 0 ? (
        <ol className={`border-t ${LINE}`}>
          {points.map(({ item, index }) => (
            <li
              key={index}
              className={`group/point relative grid grid-cols-[3rem_1fr] gap-2 border-b py-3.5 text-[1.05rem] leading-relaxed ${LINE}`}
            >
              <span className={`pt-1 ${MONO} ${FAINT}`}>{toIndexLabel(index)}</span>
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
        </ol>
      ) : null}
      <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-4" />
    </div>
  );
}

function Scenes({ ui, path, project }: { ui: TemplateUi; path: string; project: Project }) {
  const shown = visibleSubsections(ui, project.subsections);
  if (!ui.isEditing && shown.length === 0) return null;
  return (
    <div className="mt-12">
      <div className="grid gap-4 @3xl:grid-cols-2">
        {shown.map(({ item, index }) => (
          <section key={item.id} className={`group/sub relative rounded-xl border p-5 ${LINE}`}>
            <ui.ItemActions
              list={`${path}.subsections`}
              index={index}
              label="subsection"
              className="group-hover/sub:opacity-100"
            />
            <p className={`flex gap-3 ${MONO} ${FAINT}`}>
              <span className="text-(--t-accent-text)">Sc {toIndexLabel(index)}</span>
              <ui.Text
                path={`${path}.subsections.${index}.heading`}
                value={item.heading}
                label="Subsection title"
                placeholder="Subsection title"
              />
            </p>
            <ui.Text
              as="p"
              path={`${path}.subsections.${index}.body`}
              value={item.body.text}
              label="Subsection text"
              placeholder="Write this part of the story"
              isMultiline
              className={`mt-3 leading-relaxed ${MUTED}`}
            />
          </section>
        ))}
      </div>
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
    </div>
  );
}

export function ProjectPanel({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <div className="group relative">
      <ui.ItemActions list="projects" index={index} label="project" />
      <ui.Text
        as="h2"
        path={`${path}.title`}
        value={project.title.text}
        label="Project title"
        placeholder="Project title"
        className={TITLE}
      />
      <Credits>
        {ui.isEditing || project.role.trim() ? (
          <CreditRow label="Role">
            <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
          </CreditRow>
        ) : null}
        {ui.isEditing || project.year.trim() ? (
          <CreditRow label="Year">
            <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
          </CreditRow>
        ) : null}
        <StackCredit ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      </Credits>
      <ShotList ui={ui} path={path} items={project.highlights} />
      <Scenes ui={ui} path={path} project={project} />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Watch it live ↗"
        className="mt-10 inline-flex h-11 items-center rounded-full bg-(--t-accent) px-5 font-semibold text-(--t-on-accent) transition-transform hover:-translate-y-0.5"
      />
    </div>
  );
}

export function RolePanel({ ui, job, index }: { ui: TemplateUi; job: Experience; index: number }) {
  const path = `experience.${index}`;
  return (
    <div className="group relative">
      <ui.ItemActions list="experience" index={index} label="role" />
      <ui.Text
        as="h2"
        path={`${path}.role`}
        value={job.role}
        label="Role"
        placeholder="Your role"
        className={TITLE}
      />
      <Credits>
        <CreditRow label="At">
          <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
        </CreditRow>
        {ui.isEditing || job.period.trim() ? (
          <CreditRow label="When">
            <ui.Text path={`${path}.period`} value={job.period} label="Period" placeholder="2022 to now" />
          </CreditRow>
        ) : null}
        <StackCredit ui={ui} path={path} label={job.stackLabel} items={job.stack} />
      </Credits>
      <ShotList ui={ui} path={path} items={job.highlights} />
    </div>
  );
}
