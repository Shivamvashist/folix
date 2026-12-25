import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { toAnchorId } from '../parts';
import type { TemplateUi } from '../types';
import { LINE, LOUD, MUTED, SCROLL_TOP, TITLE } from './style';
import { Points, Story, Tools } from './story';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

type CameoSectionProps = {
  id: string;
  title: string;
  /** A small drawing beside the title. */
  doodle?: ReactNode;
  /** Nothing comes before it on the paper, so it needs no space above. */
  isFirst: boolean;
  children: ReactNode;
};

export function CameoSection({ id, title, doodle, isFirst, children }: CameoSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`${isFirst ? '' : 'pt-24 @4xl:pt-36'} ${SCROLL_TOP}`}
    >
      <div className="mb-10 flex items-end justify-between gap-6 @4xl:mb-14">
        <h2 id={`${id}-title`} className={`text-[clamp(2.2rem,5.6cqi,5rem)] leading-[0.95] ${TITLE}`}>
          {title}
        </h2>
        {doodle}
      </div>
      {children}
    </section>
  );
}

/** While editing there is no pile: every project lies open, one under the other. */
export function OpenCards({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="space-y-5">
        {content.projects.map((project, index) => {
          const path = `projects.${index}`;
          return (
            <li
              key={project.id}
              id={toAnchorId('work', project.id)}
              className="group relative rounded-[2rem] bg-[oklch(0.995_0.002_85)] px-6 py-8 @4xl:px-10"
            >
              <ui.ItemActions list="projects" index={index} label="project" />
              <div className="flex items-baseline justify-between gap-6">
                <ui.Text
                  as="h3"
                  path={`${path}.title`}
                  value={project.title.text}
                  label="Project title"
                  placeholder="Project title"
                  className={`text-[clamp(1.45rem,2.9cqi,2.6rem)] leading-[1.08] ${TITLE}`}
                />
                <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
              </div>
              <ui.Text
                as="p"
                path={`${path}.role`}
                value={project.role}
                label="Your role"
                placeholder="Your role"
                className="mt-2 mb-6"
              />
              <Story ui={ui} project={project} index={index} />
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="mt-6" />
    </>
  );
}

const YEAR = /\b(?:19|20)\d{2}\b/;

/** Roles by the year they began, in figures that stretch when you rest on them. */
export function Roles({ content, ui }: SectionProps) {
  return (
    <>
      <ol className={`border-b ${LINE}`}>
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          const year = YEAR.exec(job.period)?.[0];
          return (
            <li
              key={job.id}
              id={toAnchorId('role', job.id)}
              className={`group relative grid gap-x-12 gap-y-5 border-t py-9 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] @4xl:py-12 ${LINE} ${SCROLL_TOP}`}
            >
              <ui.ItemActions list="experience" index={index} label="role" />
              <div>
                {year ? (
                  <span
                    aria-hidden="true"
                    className={`block h-[0.74em] text-[clamp(3.4rem,8.4cqi,7.6rem)] leading-[0.74] whitespace-nowrap [font-stretch:62%] transition-[font-stretch] duration-500 ease-out group-hover:[font-stretch:100%] motion-reduce:transition-none ${LOUD}`}
                  >
                    {year}
                  </span>
                ) : null}
                <ui.Text
                  as="p"
                  path={`${path}.period`}
                  value={job.period}
                  label="Period"
                  placeholder="2022 to now"
                  className={`${year ? 'mt-5' : ''} ${MUTED}`}
                />
              </div>
              <div>
                <ui.Text
                  as="h3"
                  path={`${path}.role`}
                  value={job.role}
                  label="Role"
                  placeholder="Your role"
                  className={`text-[clamp(1.4rem,2.3cqi,2rem)] leading-tight ${TITLE}`}
                />
                <ui.Text
                  as="p"
                  path={`${path}.company`}
                  value={job.company}
                  label="Company"
                  placeholder="Company"
                  className={`mt-1 mb-5 text-[1.08rem] ${MUTED}`}
                />
                <Points ui={ui} path={path} items={job.highlights} />
                {job.stack.length > 0 ? (
                  <Tools ui={ui} path={path} label={job.stackLabel} items={job.stack} />
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-5" />
    </>
  );
}

export function Skills({ content, ui }: SectionProps) {
  return (
    <>
      <dl className={`border-b ${LINE}`}>
        {content.skills.map((group, index) => (
          <div
            key={group.id}
            className={`group relative grid gap-x-12 gap-y-3 border-t py-7 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] @4xl:py-9 ${LINE}`}
          >
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <dt className={`text-[1.08rem] @4xl:mt-1.5 ${MUTED}`}>
              <ui.Text
                path={`skills.${index}.group`}
                value={group.group}
                label="Skill group name"
                placeholder="Group name"
              />
            </dt>
            <dd className={`text-[clamp(1.4rem,2.3cqi,2rem)] leading-[1.25] ${TITLE}`}>
              {ui.isEditing ? (
                <ui.Text
                  path={`skills.${index}.items`}
                  value={group.items.join(', ')}
                  label="Skills, separated by commas"
                  placeholder="Skills, separated by commas"
                />
              ) : (
                <ul className="flex flex-wrap gap-x-[1.1em] gap-y-1.5">
                  {group.items
                    .filter((item) => item.trim() !== '')
                    .map((item, at) => (
                      <li
                        key={`${item}-${at}`}
                        className="cursor-default underline decoration-transparent decoration-wavy decoration-[2.5px] underline-offset-[0.22em] transition-[text-decoration-color] duration-300 hover:decoration-(--t-accent-text) hover:duration-100"
                      >
                        {item}
                      </li>
                    ))}
                </ul>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-5" />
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
            <li
              key={item.id}
              className={`group relative grid gap-x-12 gap-y-2 border-t py-7 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] @4xl:py-9 ${LINE}`}
            >
              <ui.ItemActions list="education" index={index} label="entry" />
              <ui.Text
                as="p"
                path={`${path}.period`}
                value={item.period}
                label="Period"
                placeholder="2016 to 2020"
                className={`text-[1.08rem] @4xl:mt-1 ${MUTED}`}
              />
              <div className="@4xl:col-start-2">
                <ui.Text
                  as="h3"
                  path={`${path}.qualification`}
                  value={item.qualification}
                  label="Qualification"
                  placeholder="Qualification"
                  className={`text-[clamp(1.4rem,2.3cqi,2rem)] leading-tight ${TITLE}`}
                />
                <ui.Text
                  as="p"
                  path={`${path}.school`}
                  value={item.school}
                  label="School"
                  placeholder="School"
                  className={`mt-1 text-[1.08rem] ${MUTED}`}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-5" />
    </>
  );
}
