import type { AiText, PortfolioContent, Project } from '@folix/schema';

import { isBetween, ProjectLink, toIndexLabel, toItemKey, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { Frame } from './frame';
import { INK_LINE, INK_MUTED, MONO_LABEL } from './style';

/** Frames for the work itself: one per project, and one timeline for every role. */

function StackPills({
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
    <div className="mt-4 flex flex-wrap items-center gap-1.5">
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Stack"
        className={`mr-1.5 ${MONO_LABEL} ${INK_MUTED}`}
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
        items.map((item, at) => (
          <span
            key={toItemKey(item, at)}
            className="rounded-md bg-[oklch(0.18_0.01_270)]/6 px-2 py-1 font-mono text-[0.72rem]"
          >
            {item}
          </span>
        ))
      )}
    </div>
  );
}

function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: AiText[] }) {
  const points = visiblePoints(ui, items);
  return (
    <div className="mt-6">
      {points.length > 0 ? (
        <ul className="space-y-2.5">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3 leading-relaxed">
              <span
                aria-hidden="true"
                className="mt-[0.6em] size-1.5 shrink-0 rotate-45 bg-(--t-accent-text)"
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

export function ProjectFrame({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  const subsections = visibleSubsections(ui, project.subsections);
  return (
    <Frame id={`work-${project.id}`} label={`Work / ${toIndexLabel(index)}`} width={540}>
      <div className="group relative">
        <ui.ItemActions list="projects" index={index} label="project" />
        <div className="flex items-start justify-between gap-6">
          {/* The number is drawn in outline, so it reads as a mark and not as content. */}
          <span
            aria-hidden="true"
            className="text-[4.5rem] leading-[0.8] font-semibold tracking-[-0.06em] text-transparent [-webkit-text-stroke:1.5px_var(--t-accent-text)]"
          >
            {toIndexLabel(index)}
          </span>
          <p className={`flex flex-col items-end gap-1 text-right ${MONO_LABEL} ${INK_MUTED}`}>
            <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
            <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
          </p>
        </div>
        <ui.Text
          as="h3"
          path={`${path}.title`}
          value={project.title.text}
          label="Project title"
          placeholder="Project title"
          className="mt-6 block font-title text-[2rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance"
        />
        <StackPills ui={ui} path={path} label={project.stackLabel} items={project.stack} />
        <Points ui={ui} path={path} items={project.highlights} />

        {ui.isEditing || subsections.length > 0 ? (
          <div className="mt-6 space-y-3">
            {subsections.map(({ item, index: subIndex }) => (
              <div
                key={item.id}
                className={`group/sub relative rounded-xl border border-dashed p-4 ${INK_LINE}`}
              >
                <ui.ItemActions
                  list={`${path}.subsections`}
                  index={subIndex}
                  label="subsection"
                  className="group-hover/sub:opacity-100"
                />
                <ui.Text
                  as="h3"
                  path={`${path}.subsections.${subIndex}.heading`}
                  value={item.heading}
                  label="Subsection title"
                  placeholder="Subsection title"
                  className={`${MONO_LABEL} ${INK_MUTED}`}
                />
                <ui.Text
                  as="p"
                  path={`${path}.subsections.${subIndex}.body`}
                  value={item.body.text}
                  label="Subsection text"
                  placeholder="Write this part of the story"
                  className="mt-2 leading-relaxed"
                />
              </div>
            ))}
            <ui.AddItem list={`${path}.subsections`} label="Add subsection" />
          </div>
        ) : null}

        <ProjectLink
          ui={ui}
          path={`${path}.url`}
          url={project.url}
          label="Open project ↗"
          className="mt-7 inline-flex rounded-full bg-[oklch(0.18_0.01_270)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-(--t-accent) hover:text-(--t-on-accent)"
        />
      </div>
    </Frame>
  );
}

export function ExperienceFrame({ content, ui }: { content: PortfolioContent; ui: TemplateUi }) {
  return (
    <Frame id="experience" label="Experience" width={580}>
      <p className={`${MONO_LABEL} ${INK_MUTED}`}>Where I have worked</p>
      <ol className="relative mt-6 space-y-9 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-[oklch(0.18_0.01_270)]/12">
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <li key={job.id} className="group relative pl-8">
              <span
                aria-hidden="true"
                className="absolute top-1.5 left-0 size-[11px] rounded-full border-2 border-(--t-accent-text) bg-white"
              />
              <ui.ItemActions list="experience" index={index} label="role" />
              <ui.Text
                as="p"
                path={`${path}.period`}
                value={job.period}
                label="Period"
                placeholder="2022 to now"
                className={`${MONO_LABEL} ${INK_MUTED}`}
              />
              <h3 className="mt-1.5 font-title text-xl font-semibold tracking-tight">
                <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                {isBetween(ui, job.role, job.company) ? (
                  <span className={`font-normal ${INK_MUTED}`}> at </span>
                ) : null}
                <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
              </h3>
              <StackPills ui={ui} path={path} label={job.stackLabel} items={job.stack} />
              <Points ui={ui} path={path} items={job.highlights} />
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-7" />
    </Frame>
  );
}
