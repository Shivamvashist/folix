import type { AiText, Subsection } from '@folix/schema';

import { visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';

/** Console's building blocks for projects and roles: the stack line, pointers and subsections. */

const DIM = 'text-[oklch(0.62_0.015_250)]';

type StackLineProps = {
  ui: TemplateUi;
  /** Path of the project or role, such as `projects.0`. */
  path: string;
  label: string;
  items: readonly string[];
};

/**
 * The tools line under a title, written like a config value: `stack: [ react, next.js ]`.
 * The label is renamable. It sits apart from the story below it on purpose.
 */
export function ConsoleStack({ ui, path, label, items }: StackLineProps) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <p className={`mt-2 text-xs ${DIM}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="stack"
        className="text-(--t-accent-text)"
      />
      <span aria-hidden="true">: [ </span>
      <ui.Text
        path={`${path}.stack`}
        value={items.join(', ')}
        label="Tools, separated by commas"
        placeholder="tools, separated by commas"
      />
      <span aria-hidden="true"> ]</span>
    </p>
  );
}

type PointersProps = {
  ui: TemplateUi;
  path: string;
  items: readonly AiText[];
  className?: string;
};

/** Points as plain dashes, like a commit message body. */
export function ConsolePointers({ ui, path, items, className }: PointersProps) {
  return (
    <div className={className}>
      {visiblePoints(ui, items).length > 0 ? (
        <ul className="space-y-1 font-sans">
          {visiblePoints(ui, items).map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-2.5">
              <span aria-hidden="true" className={DIM}>
                -
              </span>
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
    </div>
  );
}

type SubsectionsProps = {
  ui: TemplateUi;
  path: string;
  items: readonly Subsection[];
};

/** Sections the owner named themselves, as labelled fields, like front matter. */
export function ConsoleSubsections({ ui, path, items }: SubsectionsProps) {
  const shown = visibleSubsections(ui, items);
  if (!ui.isEditing && shown.length === 0) return null;
  return (
    <div className="mt-5">
      {shown.length > 0 ? (
        <dl className="space-y-3">
          {shown.map(({ item, index }) => (
            <div
              key={item.id}
              className="group/sub relative grid gap-x-4 gap-y-0.5 @2xl:grid-cols-[9rem_1fr]"
            >
              <ui.ItemActions
                list={`${path}.subsections`}
                index={index}
                label="subsection"
                className="group-hover/sub:opacity-100"
              />
              <dt className="text-(--t-accent-text)">
                <ui.Text
                  path={`${path}.subsections.${index}.heading`}
                  value={item.heading}
                  label="Subsection title"
                  placeholder="title"
                />
                <span aria-hidden="true">:</span>
              </dt>
              <ui.Text
                as="dd"
                path={`${path}.subsections.${index}.body`}
                value={item.body.text}
                label="Subsection text"
                placeholder="Write this part of the story"
                isMultiline
                className="font-sans"
              />
            </div>
          ))}
        </dl>
      ) : null}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-3" />
    </div>
  );
}
