import type { AiText, Subsection } from '@folix/schema';

import { toItemKey, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';

/** Folio's building blocks for projects and roles: the stack line, pointers and subsections. */

const MUTED = 'text-[oklch(0.46_0.012_60)]';
const LINE = 'border-[oklch(0.19_0.01_60)]/15';
const LABEL = `font-mono text-[0.7rem] tracking-[0.16em] uppercase ${MUTED}`;

type StackLineProps = {
  ui: TemplateUi;
  /** Path of the project or role, such as `projects.0`. */
  path: string;
  label: string;
  items: readonly string[];
};

/**
 * The tools line under a title: a small renamable label, then the tools as quiet pills. It is
 * set apart from the subsections on purpose: it is a fact about the work, not part of the story.
 */
export function FolioStack({ ui, path, label, items }: StackLineProps) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Stack"
        className={LABEL}
      />
      {ui.isEditing ? (
        <ui.Text
          path={`${path}.stack`}
          value={items.join(', ')}
          label="Tools, separated by commas"
          placeholder="Tools, separated by commas"
          className="font-mono text-xs"
        />
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((item, at) => (
            <li
              key={toItemKey(item, at)}
              className={`rounded-full border px-2.5 py-0.5 font-mono text-xs ${LINE}`}
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type PointersProps = {
  ui: TemplateUi;
  path: string;
  items: readonly AiText[];
  className?: string;
};

/** Short points, each marked with the accent. */
export function FolioPointers({ ui, path, items, className }: PointersProps) {
  return (
    <div className={className}>
      {visiblePoints(ui, items).length > 0 ? (
        <ul className="space-y-2">
          {visiblePoints(ui, items).map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3 leading-relaxed">
              <span
                aria-hidden="true"
                className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-(--t-accent)"
              />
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

type SubsectionsProps = {
  ui: TemplateUi;
  path: string;
  items: readonly Subsection[];
};

/** Sections the owner named themselves, laid out as a row of panels. */
export function FolioSubsections({ ui, path, items }: SubsectionsProps) {
  const shown = visibleSubsections(ui, items);
  if (!ui.isEditing && shown.length === 0) return null;
  return (
    <div className="mt-8">
      {shown.length > 0 ? (
        <dl className="grid gap-4 @3xl:grid-cols-2 @5xl:grid-cols-3">
          {shown.map(({ item, index }) => (
            <div key={item.id} className={`group/sub relative rounded-2xl border p-5 ${LINE}`}>
              <ui.ItemActions
                list={`${path}.subsections`}
                index={index}
                label="subsection"
                className="group-hover/sub:opacity-100"
              />
              <ui.Text
                as="dt"
                path={`${path}.subsections.${index}.heading`}
                value={item.heading}
                label="Subsection title"
                placeholder="Subsection title"
                className={LABEL}
              />
              <ui.Text
                as="dd"
                path={`${path}.subsections.${index}.body`}
                value={item.body.text}
                label="Subsection text"
                placeholder="Write this part of the story"
                className="mt-3 leading-relaxed"
              />
            </div>
          ))}
        </dl>
      ) : null}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
    </div>
  );
}
