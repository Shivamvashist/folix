import type { AiText, Experience, PortfolioContent, Project } from '@folix/schema';
import type { ReactNode } from 'react';

import { MessageBox } from '../message/message-box';
import { PullSend } from '../message/pull-send';
import { EditableLink, getMailto, ProjectLink, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import { DriftWords } from './drift-words';
import { DropALine } from './drop-a-line';
import { Stone } from './stones';
import { FOCUS, MESSAGE_LOOK, MUTED, SERIF, SHALLOW } from './style';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

export function PondSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-28 @3xl:pt-44 ${SCROLL_TOP}`}>
      <h2
        id={`${id}-title`}
        className={`mb-12 text-center text-[clamp(2.1rem,5cqi,3.4rem)] leading-none tracking-[-0.02em] @3xl:mb-16 ${SERIF}`}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: readonly AiText[] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="space-y-3">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3.5 leading-relaxed">
              <span
                aria-hidden="true"
                className="mt-[0.55em] size-2 shrink-0 rounded-[50%_50%_50%_0] bg-(--t-accent) ring-1 ring-[oklch(0.25_0.04_215/0.35)]"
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
        className="text-[oklch(0.25_0.04_215)]"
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

/** The whole story of one project, as it comes up from under its pad. */
export function ProjectPanel({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <>
      <ui.Text
        as="h3"
        path={`${path}.title`}
        value={project.title.text}
        label="Project title"
        placeholder="Project title"
        className={`text-[clamp(1.6rem,4cqi,2.4rem)] leading-tight tracking-[-0.015em] text-balance ${SERIF}`}
      />
      <p className={`mt-2 mb-7 flex flex-wrap gap-x-3 ${MUTED}`}>
        <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
        <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
      </p>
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
            className={`text-xl ${SERIF}`}
          />
          <ui.Text
            as="p"
            path={`${path}.subsections.${subIndex}.body`}
            value={item.body.text}
            label="Subsection text"
            placeholder="Write this part of the story"
            className={`mt-1 leading-relaxed ${MUTED}`}
          />
        </div>
      ))}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
      <Stack ui={ui} path={path} item={project} />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Visit the project ↗"
        className={`mt-7 inline-block rounded underline decoration-(--t-accent) decoration-2 underline-offset-4 ${FOCUS}`}
      />
    </>
  );
}

/** Roles as stepping stones, with the current running between them. */
export function Crossing({ content, ui }: SectionProps) {
  const last = content.experience.length - 1;
  return (
    <>
      <ol className="mx-auto max-w-3xl space-y-14">
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <li
              key={job.id}
              className="group relative grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 @3xl:grid-cols-[14rem_minmax(0,1fr)] @3xl:gap-x-8"
            >
              <Stone
                order={index}
                label={/\d{4}/.exec(job.period)?.[0] ?? ''}
                isLast={index === last}
                isStill={ui.isEditing}
              />
              <div className="relative pt-1 pb-2 @3xl:pt-5">
                <ui.ItemActions list="experience" index={index} label="role" />
                <h3 className={`text-[1.6rem] leading-tight tracking-[-0.01em] @3xl:text-3xl ${SERIF}`}>
                  <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                </h3>
                <p className={`mt-1.5 mb-5 flex flex-wrap gap-x-3 ${MUTED}`}>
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
                <Points ui={ui} path={path} items={job.highlights} />
                <Stack ui={ui} path={path} item={job} />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-8" />
    </>
  );
}

export function Skills({ content, ui }: SectionProps) {
  return (
    <>
      <div className="mx-auto max-w-3xl space-y-14">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative text-center">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`mb-5 ${MUTED}`}
            />
            {ui.isEditing ? (
              <ui.Text
                as="p"
                path={`skills.${index}.items`}
                value={group.items.join(', ')}
                label="Skills, separated by commas"
                placeholder="Skills, separated by commas"
                className={`text-xl ${SERIF}`}
              />
            ) : (
              <DriftWords words={group.items.filter((item) => item.trim() !== '')} order={index} />
            )}
          </div>
        ))}
      </div>
      <ui.AddItem list="skills" label="Add skill group" className="mt-6" />
    </>
  );
}

export function Schools({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="mx-auto max-w-2xl space-y-8 text-center">
        {content.education.map((item, index) => {
          const path = `education.${index}`;
          return (
            <li key={item.id} className="group relative">
              <ui.ItemActions list="education" index={index} label="entry" />
              <ui.Text
                as="p"
                path={`${path}.qualification`}
                value={item.qualification}
                label="Qualification"
                placeholder="Qualification"
                className={`text-2xl leading-snug ${SERIF}`}
              />
              <p className={`mt-1 flex flex-wrap justify-center gap-x-3 ${MUTED}`}>
                <ui.Text path={`${path}.school`} value={item.school} label="School" placeholder="School" />
                <ui.Text
                  path={`${path}.period`}
                  value={item.period}
                  label="Period"
                  placeholder="2016 to 2020"
                />
              </p>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </>
  );
}

export function Shore({ content, ui }: SectionProps) {
  const mailto = getMailto(content);
  return (
    <div className="text-center">
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="mx-auto max-w-xl text-xl leading-relaxed text-pretty"
      />
      {ui.isEditing ? (
        <ui.Text
          as="p"
          path="basics.email"
          value={content.basics.email}
          label="Email"
          placeholder="you@example.com"
          className={`mt-8 text-3xl ${SERIF}`}
        />
      ) : mailto ? (
        <>
          <DropALine href={mailto} />
          <p className={`mt-5 break-all ${MUTED}`}>{content.basics.email}</p>
        </>
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={PullSend}
        look={MESSAGE_LOOK}
        className="mx-auto mt-12 max-w-md"
      />
      <ul className="mt-10 flex flex-wrap justify-center gap-3">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className={`inline-block rounded-full px-5 py-2.5 transition-colors hover:bg-white ${SHALLOW} ${FOCUS}`}
              suffix=" ↗"
            />
            <ui.ItemActions list="basics.links" index={index} label="link" />
          </li>
        ))}
        <li>
          <ui.AddItem list="basics.links" label="Add link" />
        </li>
      </ul>
    </div>
  );
}
