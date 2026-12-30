import type { SectionId } from '@folix/schema';
import type { ReactNode } from 'react';

import type { MessageLook } from '../message/look';
import { MessageBox } from '../message/message-box';
import { SignalSend } from '../message/signal-send';
import { getMailto, isBetween, ProjectLink, toAnchorId, toIndexLabel } from '../parts';
import type { TemplateProps } from '../types';
import { ConsolePointers, ConsoleStack, ConsoleSubsections, ConsoleTools, EdgeLight } from './blocks';
import { SCROLL_TOP } from '../page';
import { BRIGHT, DIM, FOCUS, RULE } from './style';
import { LogLine } from './typed';

/** The command each section is the output of. */
export const CONSOLE_COMMANDS: Record<SectionId, string> = {
  about: 'cat about.md',
  projects: 'ls projects/',
  experience: 'git log --career',
  skills: 'skills --help',
  education: 'cat education.txt',
  contact: 'contact --open',
};

function About({ content, ui }: TemplateProps) {
  return (
    <ui.Text
      as="p"
      path="basics.bio"
      value={content.basics.bio.text}
      label="About you"
      placeholder="A short paragraph about you and how you work"
      className="max-w-2xl font-sans text-base leading-relaxed"
    />
  );
}

/** Each project is a file: a header line, the title, the stack line, points, then any named sections. */
function Projects({ content, ui }: TemplateProps) {
  return (
    <div>
      <ol className="space-y-4">
        {content.projects.map((project, index) => {
          const path = `projects.${index}`;
          return (
            <li
              key={project.id}
              id={toAnchorId('work', project.id)}
              data-lit
              className={`group relative ${SCROLL_TOP} rounded-xl border ${RULE}`}
            >
              {ui.isEditing ? null : <EdgeLight />}
              <ui.ItemActions list="projects" index={index} label="project" />
              <p className={`flex flex-wrap gap-x-4 border-b px-4 py-2.5 text-xs ${RULE} ${DIM}`}>
                <span className="text-(--t-accent-text) tabular-nums">{toIndexLabel(index)}</span>
                <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="year" />
                <ui.Text
                  path={`${path}.role`}
                  value={project.role}
                  label="Your role"
                  placeholder="your role"
                />
              </p>
              <div className="px-4 py-5 @2xl:px-5">
                <ui.Text
                  as="h3"
                  path={`${path}.title`}
                  value={project.title.text}
                  label="Project title"
                  placeholder="Project title"
                  className={`font-title text-2xl leading-tight font-semibold tracking-tight ${BRIGHT}`}
                />
                <ConsoleStack ui={ui} path={path} label={project.stackLabel} items={project.stack} />
                <ConsolePointers ui={ui} path={path} items={project.highlights} className="mt-4" />
                <ConsoleSubsections ui={ui} path={path} items={project.subsections} />
                <ProjectLink
                  ui={ui}
                  path={`${path}.url`}
                  url={project.url}
                  label="open ↗"
                  className={`mt-5 inline-block text-xs text-(--t-accent-text) underline-offset-4 hover:underline ${FOCUS}`}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="mt-5" />
    </div>
  );
}

/** Experience as a commit log: a marker, the period, then the role, its stack and what was done. */
function Experience({ content, ui }: TemplateProps) {
  return (
    <div>
      <ol className="relative">
        <LogLine />
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <li key={job.id} className="group relative pb-8 pl-6 last:pb-0">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-(--t-accent) ring-4 ring-[oklch(0.165_0.01_250)] transition-[scale,box-shadow] duration-200 ease-out group-hover:scale-125 group-hover:ring-(--t-accent)/25 motion-reduce:transition-none"
              />
              <ui.ItemActions list="experience" index={index} label="role" />
              <ui.Text
                as="p"
                path={`${path}.period`}
                value={job.period}
                label="Period"
                placeholder="2022 to now"
                className={`text-xs ${DIM}`}
              />
              <h3 className={`mt-1 font-title text-lg font-semibold ${BRIGHT}`}>
                <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                {isBetween(ui, job.role, job.company) ? (
                  <span className={`font-normal ${DIM}`}> @ </span>
                ) : null}
                <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
              </h3>
              <ConsoleStack ui={ui} path={path} label={job.stackLabel} items={job.stack} />
              <ConsolePointers ui={ui} path={path} items={job.highlights} className="mt-3" />
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-6" />
    </div>
  );
}

/** Skills as a help table: the group is the flag, the items are its description. */
function Skills({ content, ui }: TemplateProps) {
  return (
    <div>
      <dl className={`divide-y rounded-xl border ${RULE} divide-[oklch(1_0_0)]/10`}>
        {content.skills.map((group, index) => (
          <div
            key={group.id}
            className="group relative grid gap-x-6 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-white/4 @2xl:grid-cols-[10rem_1fr]"
          >
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <dt className="text-(--t-accent-text)">
              <span aria-hidden="true">--</span>
              <ui.Text
                path={`skills.${index}.group`}
                value={group.group}
                label="Skill group name"
                placeholder="group"
              />
            </dt>
            <dd className="font-sans">
              <ConsoleTools
                ui={ui}
                path={`skills.${index}.items`}
                items={group.items}
                label="Skills, separated by commas"
                placeholder="skills, separated by commas"
              />
            </dd>
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-5" />
    </div>
  );
}

function Education({ content, ui }: TemplateProps) {
  return (
    <div>
      <ol className="space-y-3">
        {content.education.map((item, index) => (
          <li key={item.id} className="group relative grid gap-x-6 @2xl:grid-cols-[10rem_1fr]">
            <ui.ItemActions list="education" index={index} label="entry" />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`text-xs leading-6 ${DIM}`}
            />
            <p className="font-sans">
              <ui.Text
                path={`education.${index}.qualification`}
                value={item.qualification}
                label="Qualification"
                placeholder="Qualification"
                className={`font-medium ${BRIGHT}`}
              />
              {isBetween(ui, item.qualification, item.school) ? <span className={DIM}>, </span> : null}
              <ui.Text
                path={`education.${index}.school`}
                value={item.school}
                label="School"
                placeholder="School"
              />
            </p>
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-5" />
    </div>
  );
}

/** The message box, in the page's own hand. */
const MESSAGE_LOOK: MessageLook = {
  label: `mb-3 block ${DIM}`,
  frame:
    'rounded-lg border border-current/45 bg-black/20 p-4 transition-colors duration-200 focus-within:border-(--t-accent)',
  message: 'min-h-18 text-base leading-relaxed caret-(--t-accent) placeholder:text-current/60',
  field: 'border-b border-current/45 text-base focus:border-(--t-accent) aria-invalid:border-current',
  small: `text-sm ${DIM}`,
  send: 'rounded-lg',
};

/** The brackets around the address open up when somebody reaches for it. */
const BRACKET = 'transition-transform duration-200 ease-out motion-reduce:transition-none';

function Contact({ content, ui }: TemplateProps) {
  const mailto = getMailto(content);
  return (
    <div>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className={`max-w-2xl font-title text-2xl leading-snug font-semibold tracking-tight @2xl:text-3xl ${BRIGHT}`}
      />
      {ui.isEditing ? (
        <p className="mt-5">
          <span className={DIM}>email: </span>
          <ui.Text
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
          />
        </p>
      ) : mailto ? (
        <a
          href={mailto}
          className={`group/mail mt-6 inline-flex max-w-full gap-2 rounded-lg bg-(--t-accent) px-6 py-3 font-medium text-(--t-on-accent) transition-transform active:scale-98 ${FOCUS}`}
        >
          <span aria-hidden="true" className={`${BRACKET} group-hover/mail:-translate-x-1.5`}>
            [
          </span>
          <span className="min-w-0 break-all">{content.basics.email}</span>
          <span aria-hidden="true" className={`${BRACKET} group-hover/mail:translate-x-1.5`}>
            ]
          </span>
        </a>
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={SignalSend}
        look={MESSAGE_LOOK}
        className="mt-10 max-w-xl"
      />
    </div>
  );
}

export const CONSOLE_SECTIONS: Record<SectionId, (props: TemplateProps) => ReactNode> = {
  about: About,
  projects: Projects,
  experience: Experience,
  skills: Skills,
  education: Education,
  contact: Contact,
};
