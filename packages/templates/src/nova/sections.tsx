import type { PortfolioContent, Project } from '@folix/schema';
import type { ReactNode } from 'react';

import {
  EditableLink,
  getMailto,
  ProjectLink,
  toAnchorId,
  visiblePoints,
  visibleSubsections,
} from '../parts';
import type { TemplateUi } from '../types';
import { type Sky, toToolKey } from './sky-data';
import { FOCUS, LINE, MUTED, RUNS, SCROLL_TOP, TITLE, TRAIL_LINK } from './style';
import { LooksAt, TrailRow } from './trail-row';

export type SectionProps = { content: PortfolioContent; ui: TemplateUi; sky: Sky | null };

/** Rows of a small column on the left (when, or what kind) and the matter on the right. */
const ROW = `group relative border-t py-6 @3xl:grid @3xl:grid-cols-[11rem_minmax(0,1fr)] @3xl:gap-8 @3xl:py-7 ${LINE}`;

function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: Project['highlights'] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="max-w-xl space-y-2.5 text-[oklch(0.87_0.01_85)]">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative pl-5 leading-relaxed text-pretty">
              <span
                aria-hidden="true"
                className="absolute top-[0.72em] left-0 size-[3px] rounded-full bg-current"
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

function Tools({ ui, path, label, items }: { ui: TemplateUi; path: string; label: string; items: string[] }) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <p className={`mt-7 ${MUTED}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Tools"
        className="mr-3"
      />
      <ui.Text
        path={`${path}.stack`}
        value={items.join(', ')}
        label="Tools, separated by commas"
        placeholder="Tools, separated by commas"
        className="text-[oklch(0.945_0.012_85)]"
      />
    </p>
  );
}

function Story({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <>
      <Points ui={ui} path={path} items={project.highlights} />
      {visibleSubsections(ui, project.subsections).map(({ item, index: subIndex }) => (
        <div key={item.id} className="group/sub relative mt-7 max-w-xl">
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
            className="font-nova text-lg"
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
      <Tools ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Visit the project"
        className={`mt-6 inline-block ${TRAIL_LINK} ${FOCUS}`}
      />
    </>
  );
}

function Note({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <span className="flex flex-wrap gap-x-4">
      <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
      <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
    </span>
  );
}

export function Work({ content, ui }: SectionProps) {
  if (!ui.isEditing) {
    return (
      <ul className={`border-b ${LINE}`}>
        {content.projects.map((project, index) => (
          <TrailRow
            key={project.id}
            anchorId={toAnchorId('work', project.id)}
            title={project.title.text.trim() || 'Untitled project'}
            note={<Note ui={ui} project={project} index={index} />}
            startsOpen={index === 0}
          >
            <Story ui={ui} project={project} index={index} />
          </TrailRow>
        ))}
      </ul>
    );
  }
  return (
    <>
      <ul>
        {content.projects.map((project, index) => (
          <li
            key={project.id}
            id={toAnchorId('work', project.id)}
            className={`group relative border-t py-7 ${LINE}`}
          >
            <ui.ItemActions list="projects" index={index} label="project" />
            <ui.Text
              as="h3"
              path={`projects.${index}.title`}
              value={project.title.text}
              label="Project title"
              placeholder="Project title"
              className={`text-[clamp(1.6rem,3.1cqi,2.5rem)] leading-[1.12] ${TITLE}`}
            />
            <div className={`mt-1.5 mb-6 ${MUTED}`}>
              <Note ui={ui} project={project} index={index} />
            </div>
            <Story ui={ui} project={project} index={index} />
          </li>
        ))}
      </ul>
      <ui.AddItem list="projects" label="Add project" className="mt-4" />
    </>
  );
}

/** As long as the role was: the same line that stands for it in the sky, laid out straight. */
function Length({ sky, targetId }: { sky: Sky | null; targetId: string }) {
  const trail = sky?.trails.find((one) => one.targetId === targetId);
  if (!sky || !trail) return null;
  const share = (trail.end - trail.start) / (sky.last - sky.first + 1);
  return (
    <span
      aria-hidden="true"
      style={{ width: `${Math.round(Math.max(4, share * 100))}%` }}
      className="mt-3 hidden h-[3px] rounded-full bg-current opacity-60 transition-[background-color,opacity] duration-300 group-hover:bg-(--t-accent) group-hover:opacity-100 @3xl:block"
    />
  );
}

export function Roles({ content, ui, sky }: SectionProps) {
  return (
    <>
      <ol className={`border-b ${LINE}`}>
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          const targetId = toAnchorId('role', job.id);
          return (
            <li key={job.id} id={targetId} data-trail={targetId} className={SCROLL_TOP}>
              <LooksAt targetIds={ui.isEditing ? [] : [targetId]} className={ROW}>
                <ui.ItemActions list="experience" index={index} label="role" />
                <div className={`mb-2 @3xl:mt-1 @3xl:mb-0 ${MUTED}`}>
                  <ui.Text
                    path={`${path}.period`}
                    value={job.period}
                    label="Period"
                    placeholder="2022 to now"
                  />
                  <Length sky={sky} targetId={targetId} />
                </div>
                <div>
                  <h3 className={`text-[1.55rem] leading-tight ${TITLE}`}>
                    <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                  </h3>
                  <ui.Text
                    as="p"
                    path={`${path}.company`}
                    value={job.company}
                    label="Company"
                    placeholder="Company"
                    className={`mt-0.5 mb-4 ${MUTED}`}
                  />
                  <Points ui={ui} path={path} items={job.highlights} />
                </div>
              </LooksAt>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-4" />
    </>
  );
}

export function Skills({ content, ui, sky }: SectionProps) {
  const using = (skill: string) =>
    (sky?.trails ?? [])
      .filter(({ tools }) => tools.includes(toToolKey(skill)))
      .map((trail) => trail.targetId);
  return (
    <>
      <dl className={`border-b ${LINE}`}>
        {content.skills.map((group, index) => (
          <div key={group.id} className={ROW}>
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <dt className={`mb-2 @3xl:mt-1 @3xl:mb-0 ${MUTED}`}>
              <ui.Text
                path={`skills.${index}.group`}
                value={group.group}
                label="Skill group name"
                placeholder="Group name"
              />
            </dt>
            <dd className={`text-[1.4rem] leading-snug ${TITLE}`}>
              {ui.isEditing ? (
                <ui.Text
                  path={`skills.${index}.items`}
                  value={group.items.join(', ')}
                  label="Skills, separated by commas"
                  placeholder="Skills, separated by commas"
                />
              ) : (
                <ul className="flex flex-wrap gap-x-7 gap-y-2">
                  {group.items
                    .filter((item) => item.trim() !== '')
                    .map((item, at) => (
                      <li key={`${item}-${at}`}>
                        <LooksAt
                          targetIds={using(item)}
                          className={`cursor-default ${using(item).length > 0 ? RUNS : ''}`}
                        >
                          {item}
                        </LooksAt>
                      </li>
                    ))}
                </ul>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-4" />
    </>
  );
}

export function Education({ content, ui }: SectionProps) {
  return (
    <>
      <ol className={`border-b ${LINE}`}>
        {content.education.map((item, index) => {
          const path = `education.${index}`;
          return (
            <li key={item.id} className={ROW}>
              <ui.ItemActions list="education" index={index} label="entry" />
              <ui.Text
                as="p"
                path={`${path}.period`}
                value={item.period}
                label="Period"
                placeholder="2016 to 2020"
                className={`mb-2 @3xl:mt-1 @3xl:mb-0 ${MUTED}`}
              />
              <div>
                <ui.Text
                  as="h3"
                  path={`${path}.qualification`}
                  value={item.qualification}
                  label="Qualification"
                  placeholder="Qualification"
                  className={`text-[1.55rem] leading-tight ${TITLE}`}
                />
                <ui.Text
                  as="p"
                  path={`${path}.school`}
                  value={item.school}
                  label="School"
                  placeholder="School"
                  className={`mt-0.5 ${MUTED}`}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-4" />
    </>
  );
}

/** The way to get in touch. `muted` depends on whether it is still night or already dawn. */
export function Contact({
  content,
  ui,
  muted,
}: {
  content: PortfolioContent;
  ui: TemplateUi;
  muted: string;
}) {
  const mailto = getMailto(content);
  return (
    <>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        isMultiline
        className={`max-w-[20ch] text-[clamp(2rem,5cqi,4rem)] leading-[1.08] text-balance ${TITLE}`}
      />
      <div className="mt-10 text-[clamp(1.25rem,2.6cqi,1.9rem)]">
        {ui.isEditing ? (
          <ui.Text
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
          />
        ) : mailto ? (
          <a href={mailto} className={`break-all ${TRAIL_LINK} ${FOCUS}`}>
            {content.basics.email}
          </a>
        ) : null}
      </div>
      <ul className={`mt-10 flex flex-wrap gap-x-8 gap-y-3 ${muted}`}>
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className={`${TRAIL_LINK} ${FOCUS}`}
            />
            <ui.ItemActions list="basics.links" index={index} label="link" />
          </li>
        ))}
        <li>
          <ui.AddItem list="basics.links" label="Add link" />
        </li>
      </ul>
    </>
  );
}

export function NovaSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-24 @3xl:pt-36 ${SCROLL_TOP}`}>
      <h2 id={`${id}-title`} className={`mb-8 text-[clamp(1.25rem,2cqi,1.5rem)] @3xl:mb-10 ${TITLE}`}>
        {title}
      </h2>
      {children}
    </section>
  );
}
