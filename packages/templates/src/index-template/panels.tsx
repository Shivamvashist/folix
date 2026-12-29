import type { Experience, PortfolioContent, Project } from '@folix/schema';

import { FoldSend } from '../message/fold-send';
import { MessageBox } from '../message/message-box';
import {
  EditableLink,
  getMailto,
  isBetween,
  ProjectLink,
  toIndexLabel,
  visiblePoints,
  visibleSubsections,
} from '../parts';
import type { TemplateUi } from '../types';
import { ScrambleText } from './scramble-text';
import { EYEBROW, LINE, MESSAGE_LOOK, MONO, MUTED, TITLE } from './style';

/**
 * The detail panels of Index: what shows on the right when an entry is picked. Each is plain
 * server markup built from `ui`, so the public page and the editor share it.
 */

type PanelProps = { content: PortfolioContent; ui: TemplateUi };

/** A big title: resolves out of noise on the public page, typed into in the editor. */
function Title({
  ui,
  path,
  value,
  placeholder,
}: {
  ui: TemplateUi;
  path: string;
  value: string;
  placeholder: string;
}) {
  if (ui.isEditing) {
    return (
      <ui.Text as="h2" path={path} value={value} label="Title" placeholder={placeholder} className={TITLE} />
    );
  }
  return <ScrambleText as="h2" text={value} className={TITLE} />;
}

function Stack({ ui, path, label, items }: { ui: TemplateUi; path: string; label: string; items: string[] }) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <p className={`mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-y py-3 ${LINE}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Stack"
        className={`${MONO} ${MUTED}`}
      />
      <ui.Text
        path={`${path}.stack`}
        value={items.join(ui.isEditing ? ', ' : ' / ')}
        label="Tools, separated by commas"
        placeholder="Tools, separated by commas"
        className="font-mono text-sm"
      />
    </p>
  );
}

function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: Project['highlights'] }) {
  const points = visiblePoints(ui, items);
  return (
    <div className="mt-8 max-w-2xl">
      {points.length > 0 ? (
        <ol className="space-y-3">
          {points.map(({ item, index }) => (
            <li
              key={index}
              className="group/point relative grid grid-cols-[2.5rem_1fr] text-lg leading-relaxed"
            >
              <span className={`pt-1.5 font-mono text-xs tabular-nums ${MUTED}`}>{toIndexLabel(index)}</span>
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
        </ol>
      ) : null}
      <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-4" />
    </div>
  );
}

export function IntroPanel({ content, ui }: PanelProps) {
  const { basics } = content;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  return (
    <div>
      <p className={EYEBROW}>
        <span>Introduction</span>
        <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
      </p>
      <ui.Text
        as="h1"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className="mt-6 font-index text-[clamp(2.6rem,6.4cqi,5.75rem)] leading-none tracking-tight text-balance"
      />
      {isAboutVisible ? (
        <ui.Text
          as="p"
          path="basics.bio"
          value={basics.bio.text}
          label="About you"
          placeholder="A short paragraph about you and how you work"
          className={`mt-8 max-w-2xl text-lg leading-relaxed ${MUTED}`}
        />
      ) : null}
    </div>
  );
}

export function ProjectPanel({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <div>
      <p className={EYEBROW}>
        <span>Project {toIndexLabel(index)}</span>
        <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
        <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
      </p>
      <div className="mt-5">
        <Title ui={ui} path={`${path}.title`} value={project.title.text} placeholder="Project title" />
      </div>
      <Stack ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      <Points ui={ui} path={path} items={project.highlights} />
      <Subsections ui={ui} path={path} project={project} />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Open the project ↗"
        className="mt-10 inline-block border-b-2 border-(--t-accent) pb-0.5 font-medium"
      />
    </div>
  );
}

function Subsections({ ui, path, project }: { ui: TemplateUi; path: string; project: Project }) {
  const shown = visibleSubsections(ui, project.subsections);
  if (!ui.isEditing && shown.length === 0) return null;
  return (
    <div className="mt-10">
      {shown.length > 0 ? (
        <div className="grid gap-x-10 gap-y-8 @3xl:grid-cols-2">
          {shown.map(({ item, index }) => (
            <div key={item.id} className={`group/sub relative border-t pt-4 ${LINE}`}>
              <ui.ItemActions
                list={`${path}.subsections`}
                index={index}
                label="subsection"
                className="group-hover/sub:opacity-100"
              />
              <ui.Text
                as="h3"
                path={`${path}.subsections.${index}.heading`}
                value={item.heading}
                label="Subsection title"
                placeholder="Subsection title"
                className={`${MONO} ${MUTED}`}
              />
              <ui.Text
                as="p"
                path={`${path}.subsections.${index}.body`}
                value={item.body.text}
                label="Subsection text"
                placeholder="Write this part of the story"
                className="mt-3 leading-relaxed"
              />
            </div>
          ))}
        </div>
      ) : null}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
    </div>
  );
}

export function RolePanel({ ui, job, index }: { ui: TemplateUi; job: Experience; index: number }) {
  const path = `experience.${index}`;
  return (
    <div>
      <p className={EYEBROW}>
        <span>Role {toIndexLabel(index)}</span>
        <ui.Text path={`${path}.period`} value={job.period} label="Period" placeholder="2022 to now" />
      </p>
      <h2 className={`mt-5 ${TITLE}`}>
        <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
        {isBetween(ui, job.role, job.company) ? <span className={`italic ${MUTED}`}> at </span> : null}
        <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
      </h2>
      <Stack ui={ui} path={path} label={job.stackLabel} items={job.stack} />
      <Points ui={ui} path={path} items={job.highlights} />
    </div>
  );
}

export function SkillsPanel({ content, ui }: PanelProps) {
  return (
    <div>
      <p className={EYEBROW}>Skills and tools</p>
      <dl className="mt-8 grid gap-x-12 gap-y-10 @3xl:grid-cols-2">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="dt"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`${MONO} ${MUTED}`}
            />
            <ui.Text
              as="dd"
              path={`skills.${index}.items`}
              value={group.items.join(', ')}
              label="Skills, separated by commas"
              placeholder="Skills, separated by commas"
              className="mt-3 font-index text-3xl leading-tight"
            />
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-8" />
    </div>
  );
}

export function EducationPanel({ content, ui }: PanelProps) {
  return (
    <div>
      <p className={EYEBROW}>Education</p>
      <ol className="mt-8">
        {content.education.map((item, index) => (
          <li
            key={item.id}
            className={`group relative grid gap-x-8 gap-y-1 border-t py-6 @3xl:grid-cols-[10rem_1fr] ${LINE}`}
          >
            <ui.ItemActions list="education" index={index} label="entry" />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`pt-2 font-mono text-xs ${MUTED}`}
            />
            <div>
              <ui.Text
                as="h3"
                path={`education.${index}.qualification`}
                value={item.qualification}
                label="Qualification"
                placeholder="Qualification"
                className="font-index text-3xl leading-tight"
              />
              <ui.Text
                as="p"
                path={`education.${index}.school`}
                value={item.school}
                label="School"
                placeholder="School"
                className={`mt-1 ${MUTED}`}
              />
            </div>
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </div>
  );
}

export function ContactPanel({ content, ui }: PanelProps) {
  const mailto = getMailto(content);
  return (
    <div>
      <p className={EYEBROW}>Contact</p>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className={`mt-6 ${TITLE}`}
      />
      {ui.isEditing ? (
        <p className="mt-10 text-2xl">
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
          className="group/mail mt-10 inline-flex max-w-full items-baseline gap-3 font-index text-[clamp(1.75rem,3.6cqi,3rem)] break-all italic"
        >
          <span className="border-b-2 border-(--t-accent) pb-1 transition-[padding] duration-300 group-hover/mail:pb-2.5">
            {content.basics.email}
          </span>
          <span
            aria-hidden="true"
            className="not-italic transition-transform duration-300 group-hover/mail:translate-x-1.5"
          >
            &rarr;
          </span>
        </a>
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={FoldSend}
        look={MESSAGE_LOOK}
        className="mt-14 max-w-xl"
      />
      <ul className="mt-12 flex flex-wrap gap-x-6 gap-y-2">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className={`${MONO} hover:text-(--t-accent-text)`}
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
