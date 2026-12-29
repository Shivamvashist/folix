import type { SectionId } from '@folix/schema';
import type { ReactNode } from 'react';

import type { MessageLook } from '../message/look';
import { MessageBox } from '../message/message-box';
import { StampSend } from '../message/stamp-send';
import { getMailto, isBetween, ProjectLink, toAnchorId, toIndexLabel } from '../parts';
import type { TemplateProps } from '../types';
import { FolioPointers, FolioStack, FolioSubsections } from './blocks';
import { SCROLL_TOP } from '../page';

const MUTED = 'text-[oklch(0.46_0.012_60)]';
const LINE = 'border-[oklch(0.19_0.01_60)]/15';
const LABEL = `font-mono text-[0.7rem] tracking-[0.16em] uppercase ${MUTED}`;

export const SECTION_TITLES: Record<SectionId, string> = {
  about: 'About',
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};

function About({ content, ui }: TemplateProps) {
  return (
    <ui.Text
      as="p"
      path="basics.bio"
      value={content.basics.bio.text}
      label="About you"
      placeholder="A short paragraph about you and how you work"
      className="max-w-3xl font-folio text-2xl leading-[1.35] tracking-[-0.01em] @2xl:text-[2rem]"
    />
  );
}

/**
 * Each project is a spread: a large title, the stack line under it, the points, then any
 * sections the owner chose to add.
 */
function Projects({ content, ui }: TemplateProps) {
  return (
    <div>
      <ol className="space-y-16">
        {content.projects.map((project, index) => {
          const path = `projects.${index}`;
          return (
            <li
              key={project.id}
              id={toAnchorId('work', project.id)}
              className={`group relative ${SCROLL_TOP}`}
            >
              <ui.ItemActions list="projects" index={index} label="project" />
              <p className={`${LABEL} flex flex-wrap gap-x-3`}>
                <span className="tabular-nums">{toIndexLabel(index)}</span>
                <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
                <ui.Text
                  path={`${path}.role`}
                  value={project.role}
                  label="Your role"
                  placeholder="Your role"
                />
              </p>
              <ui.Text
                as="h3"
                path={`${path}.title`}
                value={project.title.text}
                label="Project title"
                placeholder="Project title"
                className="mt-3 max-w-3xl font-folio text-4xl leading-[1.05] tracking-tight @2xl:text-5xl"
              />
              <FolioStack ui={ui} path={path} label={project.stackLabel} items={project.stack} />
              <FolioPointers
                ui={ui}
                path={path}
                items={project.highlights}
                className="mt-6 max-w-3xl text-lg"
              />
              <FolioSubsections ui={ui} path={path} items={project.subsections} />
              <ProjectLink
                ui={ui}
                path={`${path}.url`}
                url={project.url}
                label="View project"
                className="mt-6 inline-block text-sm font-medium underline decoration-(--t-accent) decoration-2 underline-offset-4"
              />
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="mt-10" />
    </div>
  );
}

function Experience({ content, ui }: TemplateProps) {
  return (
    <div>
      <ol>
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <li
              key={job.id}
              className={`group relative grid gap-x-10 gap-y-3 border-b py-7 first:pt-0 @3xl:grid-cols-[9rem_1fr] ${LINE}`}
            >
              <ui.ItemActions list="experience" index={index} label="role" />
              <ui.Text
                as="p"
                path={`${path}.period`}
                value={job.period}
                label="Period"
                placeholder="2022 to now"
                className={`pt-1.5 font-mono text-xs ${MUTED}`}
              />
              <div>
                <h3 className="font-folio text-2xl tracking-tight">
                  <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                  {isBetween(ui, job.role, job.company) ? <span className={MUTED}> at </span> : null}
                  <ui.Text
                    path={`${path}.company`}
                    value={job.company}
                    label="Company"
                    placeholder="Company"
                  />
                </h3>
                <FolioStack ui={ui} path={path} label={job.stackLabel} items={job.stack} />
                <FolioPointers ui={ui} path={path} items={job.highlights} className="mt-4" />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-8" />
    </div>
  );
}

function Skills({ content, ui }: TemplateProps) {
  return (
    <div>
      {/* One group reads as a single line of skills; several sit side by side. */}
      <dl
        className={
          content.skills.length > 1
            ? 'grid gap-x-10 gap-y-8 @2xl:grid-cols-2 @5xl:grid-cols-3'
            : 'grid max-w-3xl gap-y-8 [&_dd]:text-2xl @2xl:[&_dd]:text-3xl'
        }
      >
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="dt"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={LABEL}
            />
            <ui.Text
              as="dd"
              path={`skills.${index}.items`}
              value={group.items.join(', ')}
              label="Skills, separated by commas"
              placeholder="Skills, separated by commas"
              className="mt-3 font-folio text-xl leading-snug"
            />
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-8" />
    </div>
  );
}

function Education({ content, ui }: TemplateProps) {
  return (
    <div>
      <ol>
        {content.education.map((item, index) => (
          <li
            key={item.id}
            className={`group relative grid gap-x-10 gap-y-1 border-b py-5 first:pt-0 @3xl:grid-cols-[9rem_1fr] ${LINE}`}
          >
            <ui.ItemActions list="education" index={index} label="entry" />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`pt-1 font-mono text-xs ${MUTED}`}
            />
            <div>
              <ui.Text
                as="h3"
                path={`education.${index}.qualification`}
                value={item.qualification}
                label="Qualification"
                placeholder="Qualification"
                className="font-folio text-xl tracking-tight"
              />
              <ui.Text
                as="p"
                path={`education.${index}.school`}
                value={item.school}
                label="School"
                placeholder="School"
                className={MUTED}
              />
            </div>
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-8" />
    </div>
  );
}

/** The message box, in the page's own hand. */
const MESSAGE_LOOK: MessageLook = {
  label: 'mb-4 block font-folio text-2xl tracking-[-0.01em]',
  frame:
    'rounded-3xl border border-current/50 p-4 transition-colors duration-200 focus-within:border-current @2xl:p-5',
  message: 'min-h-20 px-1 text-lg leading-relaxed placeholder:text-current/65',
  send: 'rounded-full',
};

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
        className="max-w-3xl font-folio text-4xl leading-[1.08] tracking-[-0.025em] @2xl:text-6xl"
      />
      {ui.isEditing ? (
        <p className="mt-8 text-lg">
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
          className="mt-8 inline-flex max-w-full items-center gap-2 rounded-full bg-(--t-accent) px-6 py-3 font-medium break-all text-(--t-on-accent) transition-transform hover:-translate-y-0.5"
        >
          {content.basics.email}
          <span aria-hidden="true">&rarr;</span>
        </a>
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={StampSend}
        look={MESSAGE_LOOK}
        className="mt-10 max-w-xl"
      />
    </div>
  );
}

export const FOLIO_SECTIONS: Record<SectionId, (props: TemplateProps) => ReactNode> = {
  about: About,
  projects: Projects,
  experience: Experience,
  skills: Skills,
  education: Education,
  contact: Contact,
};
