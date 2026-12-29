import type { Experience, PortfolioContent, Project } from '@folix/schema';
import type { ReactNode } from 'react';

import { FoldSend } from '../message/fold-send';
import { MessageBox } from '../message/message-box';
import { EditableLink, getMailto, isBetween, ProjectLink, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import { CopyEmail } from './copy-email';
import { DoodlePad } from './doodle-pad';
import { DrawnRule } from './flourish';
import { CAPS, FAINT, LINE, MESSAGE_LOOK, MUTED, SERIF, toRoman } from './style';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

/** A section: a roman numeral and a small caps title over a hairline that draws itself. */
export function InkSection({
  id,
  mark,
  title,
  children,
}: {
  id: string;
  mark: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-16 ${SCROLL_TOP}`}>
      <h2 id={`${id}-title`} className="flex items-baseline gap-3">
        <span className={`${SERIF} w-6 text-base italic ${FAINT}`}>{toRoman(mark)}.</span>
        <span className={CAPS}>{title}</span>
      </h2>
      <DrawnRule className="mt-3 mb-6" />
      {children}
    </section>
  );
}

/** Points, as a compact list with a small accent dash for each. */
function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: Project['highlights'] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="space-y-2">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3 leading-relaxed">
              <span aria-hidden="true" className="mt-[0.8em] h-px w-3 shrink-0 bg-(--t-accent)" />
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

function Stack({ ui, path, label, items }: { ui: TemplateUi; path: string; label: string; items: string[] }) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <p className={`mb-5 flex flex-wrap items-baseline gap-x-2 text-sm ${MUTED}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Made with"
        className="italic"
      />
      <ui.Text
        path={`${path}.stack`}
        value={items.join(ui.isEditing ? ', ' : ' · ')}
        label="Tools, separated by commas"
        placeholder="Tools, separated by commas"
      />
    </p>
  );
}

/** The open part of a project row: role, stack, points, subsections and the link. */
export function ProjectBody({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  const subsections = visibleSubsections(ui, project.subsections);
  return (
    <div className="max-w-xl">
      <ui.Text
        as="p"
        path={`${path}.role`}
        value={project.role}
        label="Your role"
        placeholder="Your role"
        className={`mb-3 ${SERIF} italic ${MUTED}`}
      />
      <Stack ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      <Points ui={ui} path={path} items={project.highlights} />
      {subsections.map(({ item, index: subIndex }) => (
        <div key={item.id} className="group/sub relative mt-6">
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
            className={`${SERIF} text-lg italic`}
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
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Visit the project ↗"
        className="mt-6 inline-block text-sm font-medium underline decoration-(--t-accent) decoration-2 underline-offset-4"
      />
    </div>
  );
}

function Role({ ui, job, index }: { ui: TemplateUi; job: Experience; index: number }) {
  const path = `experience.${index}`;
  return (
    <li className={`group relative grid gap-x-6 gap-y-2 border-b py-5 @2xl:grid-cols-[1fr_auto] ${LINE}`}>
      <ui.ItemActions list="experience" index={index} label="role" />
      <h3 className={`${SERIF} text-xl leading-snug`}>
        <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
        {isBetween(ui, job.role, job.company) ? <span className={`italic ${MUTED}`}> at </span> : null}
        <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
      </h3>
      <ui.Text
        as="p"
        path={`${path}.period`}
        value={job.period}
        label="Period"
        placeholder="2022 to now"
        className={`font-sans text-xs tabular-nums @2xl:pt-1.5 ${FAINT}`}
      />
      <div className={`text-[0.95rem] @2xl:col-span-2 ${MUTED}`}>
        <Stack ui={ui} path={path} label={job.stackLabel} items={job.stack} />
        <Points ui={ui} path={path} items={job.highlights} />
      </div>
    </li>
  );
}

export function ExperienceList({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="-mt-6">
        {content.experience.map((job, index) => (
          <Role key={job.id} ui={ui} job={job} index={index} />
        ))}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-4" />
    </>
  );
}

export function SkillsList({ content, ui }: SectionProps) {
  return (
    <>
      <dl className="space-y-4">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative grid gap-1 @2xl:grid-cols-[9rem_1fr] @2xl:gap-6">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="dt"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`pt-1 ${CAPS} ${FAINT}`}
            />
            <ui.Text
              as="dd"
              path={`skills.${index}.items`}
              value={group.items.join(', ')}
              label="Skills, separated by commas"
              placeholder="Skills, separated by commas"
              className={`${SERIF} text-lg leading-snug`}
            />
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-4" />
    </>
  );
}

export function EducationList({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="space-y-4">
        {content.education.map((item, index) => (
          <li key={item.id} className="group relative flex flex-wrap items-baseline justify-between gap-x-6">
            <ui.ItemActions list="education" index={index} label="entry" />
            <span>
              <ui.Text
                path={`education.${index}.qualification`}
                value={item.qualification}
                label="Qualification"
                placeholder="Qualification"
                className={`${SERIF} text-lg`}
              />
              {isBetween(ui, item.qualification, item.school) ? <span className={MUTED}>, </span> : null}
              <ui.Text
                path={`education.${index}.school`}
                value={item.school}
                label="School"
                placeholder="School"
                className={`${SERIF} italic ${MUTED}`}
              />
            </span>
            <ui.Text
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`font-sans text-xs tabular-nums ${FAINT}`}
            />
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-4" />
    </>
  );
}

export function ContactBlock({ content, ui }: SectionProps) {
  const mailto = getMailto(content);
  return (
    <div>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className={`${SERIF} mb-8 text-[clamp(1.6rem,4.6cqi,2.4rem)] leading-[1.15] text-balance`}
      />
      {ui.isEditing ? (
        <p className={`${SERIF} text-2xl italic`}>
          <ui.Text
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
          />
        </p>
      ) : mailto ? (
        <CopyEmail email={content.basics.email.trim()} mailto={mailto} />
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={FoldSend}
        look={MESSAGE_LOOK}
        className="mt-10 max-w-xl"
      />
      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className="underline decoration-current/25 underline-offset-4 transition-colors hover:decoration-(--t-accent)"
              suffix=" ↗"
            />
            <ui.ItemActions list="basics.links" index={index} label="link" />
          </li>
        ))}
        <li>
          <ui.AddItem list="basics.links" label="Add link" />
        </li>
      </ul>
      {ui.isEditing ? null : <DoodlePad />}
    </div>
  );
}
