import type { Project } from '@folix/schema';

import { ProjectLink, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { FOCUS, SCRIBBLED } from './style';

type PointsProps = { ui: TemplateUi; path: string; items: Project['highlights']; className?: string };

export function Points({ ui, path, items, className = '' }: PointsProps) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className={`max-w-[38rem] space-y-3 ${className}`}>
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative leading-relaxed text-pretty">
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

type ToolsProps = { ui: TemplateUi; path: string; label: string; items: string[] };

export function Tools({ ui, path, label, items }: ToolsProps) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <p className="mt-6 leading-relaxed">
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Tools"
        className="mr-2.5 font-semibold"
      />
      <ui.Text
        path={`${path}.stack`}
        value={items.join(', ')}
        label="Tools, separated by commas"
        placeholder="Tools, separated by commas"
      />
    </p>
  );
}

/** Everything there is to say about a project, below its title. */
export function Story({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <>
      <Points ui={ui} path={path} items={project.highlights} className="text-[1.08rem]" />
      {visibleSubsections(ui, project.subsections).map(({ item, index: subIndex }) => (
        <div key={item.id} className="group/sub relative mt-7 max-w-[38rem]">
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
            className="text-[1.08rem] font-semibold"
          />
          <ui.Text
            as="p"
            path={`${path}.subsections.${subIndex}.body`}
            value={item.body.text}
            label="Subsection text"
            placeholder="Write this part of the story"
            isMultiline
            className="mt-1 leading-relaxed text-pretty"
          />
        </div>
      ))}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
      <Tools ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Visit the project"
        className={`mt-6 inline-block font-semibold ${SCRIBBLED} ${FOCUS}`}
      />
    </>
  );
}
