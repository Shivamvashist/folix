import type { AiText, Experience, PortfolioContent, Project } from '@folix/schema';

import type { CSSProperties } from 'react';

import { fitLongestWord } from '../fit-name';
import { ProjectLink, toAnchorId, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import { Finder, InFocus } from './finder';
import { LINKED, MUTED, TITLE } from './style';

type WorkProps = { content: PortfolioContent; ui: TemplateUi };

/** Points, each marked by a square that stands up when the line is pointed at. */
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

/** One piece: what it was on the left, and what was done on the right. */
const PIECE = 'grid gap-x-[5cqi] gap-y-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]';

export function Projects({ content, ui }: WorkProps) {
  return (
    <>
      <Finder isStill={ui.isEditing}>
        <ol className="space-y-24 @3xl:space-y-32">
          {content.projects.map((project, index) => {
            const path = `projects.${index}`;
            return (
              <li
                key={project.id}
                id={toAnchorId('work', project.id)}
                data-piece
                className={`group relative ${SCROLL_TOP} ${PIECE}`}
              >
                <ui.ItemActions list="projects" index={index} label="project" />
                <div>
                  <InFocus isStill={ui.isEditing}>
                    <h3
                      style={{ '--fit': fitLongestWord(project.title.text, 0.84, 38, 24) } as CSSProperties}
                      className={`text-[clamp(1.9rem,5cqi,4.25rem)] leading-[0.98] text-balance [overflow-wrap:anywhere] @3xl:text-[length:min(var(--fit),clamp(1.9rem,4.6cqi,4.25rem))] ${TITLE}`}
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
                  </InFocus>
                  <p className={`mt-4 flex flex-wrap gap-x-4 text-lg ${MUTED}`}>
                    <ui.Text
                      path={`${path}.role`}
                      value={project.role}
                      label="Your role"
                      placeholder="Your role"
                    />
                    <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
                  </p>
                </div>
                <div className="@3xl:pt-1.5">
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
      </Finder>
      <ui.AddItem list="projects" label="Add project" className="mt-10" />
    </>
  );
}

export function Roles({ content, ui }: WorkProps) {
  return (
    <>
      <Finder isStill={ui.isEditing}>
        <ol className="space-y-20 @3xl:space-y-24">
          {content.experience.map((job, index) => {
            const path = `experience.${index}`;
            return (
              <li
                key={job.id}
                id={toAnchorId('role', job.id)}
                data-piece
                className={`group relative ${SCROLL_TOP} ${PIECE}`}
              >
                <ui.ItemActions list="experience" index={index} label="role" />
                <div>
                  <h3 className={`text-[clamp(1.4rem,2.5cqi,2.1rem)] leading-[1.1] text-balance ${TITLE}`}>
                    <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                  </h3>
                  <p className={`mt-2 flex flex-wrap gap-x-4 text-lg ${MUTED}`}>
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
                </div>
                <div className="@3xl:pt-1">
                  <Points ui={ui} path={path} items={job.highlights} />
                  <Stack ui={ui} path={path} item={job} />
                </div>
              </li>
            );
          })}
        </ol>
      </Finder>
      <ui.AddItem list="experience" label="Add role" className="mt-10" />
    </>
  );
}
