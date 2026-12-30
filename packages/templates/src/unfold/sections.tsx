import type { PortfolioContent, SectionId } from '@folix/schema';
import type { ReactNode } from 'react';

import { FoldSend } from '../message/fold-send';
import { MessageBox } from '../message/message-box';
import {
  EditableLink,
  getMailto,
  isBetween,
  ProjectLink,
  toAnchorId,
  toItemKey,
  visiblePoints,
  visibleSubsections,
} from '../parts';
import type { TemplateUi } from '../types';
import { CARD, FOCUS, getTitleFit, LINK, MESSAGE_LOOK, MUTED, TITLE } from './style';

type PartProps = { content: PortfolioContent; ui: TemplateUi };
type Work = PortfolioContent['projects'][number] | PortfolioContent['experience'][number];

/** Below the book on a phone, and level with the middle of it on a wide screen. */
const LANDING = 'scroll-mt-[calc(var(--page-top,0px)+min(46svh,78cqi)-1rem)] @4xl:scroll-mt-0';

/** The text that goes with one pair of pages. It is as tall as the window, so a page has time to turn. */
export function Leaf({
  id,
  label,
  children,
  className = '',
}: {
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      data-spread=""
      aria-label={label}
      className={`flex min-h-[58svh] flex-col pt-6 pb-16 @4xl:min-h-svh @4xl:justify-center @4xl:py-24 ${LANDING} ${className}`}
    >
      {children}
    </section>
  );
}

export function LeafTitle({ children }: { children: ReactNode }) {
  return <h2 className={`mb-8 text-[clamp(2.1rem,3.6cqi,3.6rem)] text-balance ${TITLE}`}>{children}</h2>;
}

/** Tools as folded tags. One stands up when a pointer comes near. */
function Tags({ ui, path, item }: { ui: TemplateUi; path: string; item: Work }) {
  if (ui.isEditing) {
    return (
      <p className="mt-5">
        <ui.Text
          path={`${path}.stackLabel`}
          value={item.stackLabel}
          label="Name of this line"
          placeholder="Stack"
        />
        {': '}
        <ui.Text
          path={`${path}.stack`}
          value={item.stack.join(', ')}
          label="Tools, separated by commas"
          placeholder="Tools, separated by commas"
        />
      </p>
    );
  }
  const tools = item.stack.filter((tool) => tool.trim() !== '');
  if (tools.length === 0) return null;
  return (
    <div className="mt-6">
      {item.stackLabel.trim() === '' ? null : <p className={`mb-2 text-sm ${MUTED}`}>{item.stackLabel}</p>}
      <TagList items={tools} />
    </div>
  );
}

export function TagList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-2 [perspective:30rem]">
      {items.map((item, index) => (
        <li
          key={toItemKey(item, index)}
          className={`origin-bottom rounded-[0.35rem] px-3 py-1.5 text-[0.95rem] leading-snug transition-transform duration-300 ease-[cubic-bezier(0.3,1.9,0.5,1)] hover:[transform:rotateX(-32deg)_scale(1.06)] motion-reduce:transition-none motion-reduce:hover:transform-none ${CARD}`}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Points, each with a small folded corner of card in front. */
function Points({ ui, path, item }: { ui: TemplateUi; path: string; item: Work }) {
  const points = visiblePoints(ui, item.highlights);
  return (
    <>
      <ul className="mt-6 space-y-3.5">
        {points.map(({ item: point, index }) => (
          <li key={index} className="group relative pl-7 leading-relaxed text-pretty">
            <span
              aria-hidden="true"
              className="absolute top-[0.42em] left-0 size-3.5 rotate-45 bg-[linear-gradient(135deg,var(--sheet)_50%,var(--pop)_50%)] shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-transform duration-300 group-hover:rotate-135 motion-reduce:transition-none"
            />
            <ui.Text
              path={`${path}.highlights.${index}`}
              value={point.text}
              label="Point"
              placeholder="What you did and what came of it"
            />
            <ui.ItemActions list={`${path}.highlights`} index={index} label="point" />
          </li>
        ))}
      </ul>
      <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-3" />
    </>
  );
}

/** One project, told next to its scene. */
export function Project({
  ui,
  project,
  index,
  letter,
  heading,
}: {
  ui: TemplateUi;
  project: PortfolioContent['projects'][number];
  index: number;
  /** How wide the heading font runs, to fit long words. */
  letter: number;
  /** The title of the whole section, over the first project. */
  heading: ReactNode;
}) {
  const path = `projects.${index}`;
  return (
    <Leaf
      id={toAnchorId('work', project.id)}
      label={project.title.text.trim() || 'Untitled project'}
      className="group relative"
    >
      {heading}
      <ui.ItemActions list="projects" index={index} label="project" />
      <h3
        style={getTitleFit(project.title.text, letter)}
        className={`text-[length:min(var(--under),2.4rem)] text-balance @4xl:text-[length:min(var(--beside),clamp(2rem,3.7cqi,3.75rem))] ${TITLE}`}
      >
        <ui.Text
          path={`${path}.title`}
          value={project.title.text}
          label="Project title"
          placeholder="Project title"
        />
      </h3>
      <p className={`mt-3 flex flex-wrap gap-x-3 text-[1.05rem] ${MUTED}`}>
        <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
        <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
      </p>
      <Points ui={ui} path={path} item={project} />
      {visibleSubsections(ui, project.subsections).map(({ item, index: at }) => (
        <div key={item.id} className="group relative mt-7">
          <ui.ItemActions list={`${path}.subsections`} index={at} label="section" />
          <h4 className={`text-xl ${TITLE}`}>
            <ui.Text
              path={`${path}.subsections.${at}.heading`}
              value={item.heading}
              label="Section heading"
              placeholder="Section heading"
            />
          </h4>
          <ui.Text
            as="p"
            path={`${path}.subsections.${at}.body`}
            value={item.body.text}
            label="Section text"
            placeholder="A few sentences"
            className="mt-2 leading-relaxed text-pretty"
          />
        </div>
      ))}
      <ui.AddItem list={`${path}.subsections`} label="Add section" className="mt-4" />
      <Tags ui={ui} path={path} item={project} />
      <p className="mt-6 empty:hidden">
        <ProjectLink
          ui={ui}
          path={`${path}.url`}
          url={project.url}
          label="Visit the project"
          className={`text-lg font-semibold ${LINK} ${FOCUS}`}
        />
      </p>
    </Leaf>
  );
}

export function Roles({ content, ui }: PartProps) {
  return (
    <>
      <ol className="space-y-12">
        {content.experience.map((role, index) => {
          const path = `experience.${index}`;
          return (
            <li key={role.id} id={toAnchorId('role', role.id)} className={`group relative ${LANDING}`}>
              <ui.ItemActions list="experience" index={index} label="role" />
              <h3 className={`text-[clamp(1.4rem,2.1cqi,2rem)] text-balance ${TITLE}`}>
                <ui.Text path={`${path}.role`} value={role.role} label="Role" placeholder="Role" />
                {isBetween(ui, role.role, role.company) ? ', ' : null}
                <ui.Text
                  path={`${path}.company`}
                  value={role.company}
                  label="Company"
                  placeholder="Company"
                />
              </h3>
              <ui.Text
                as="p"
                path={`${path}.period`}
                value={role.period}
                label="Period"
                placeholder="2022 to now"
                className={`mt-1.5 ${MUTED}`}
              />
              <Points ui={ui} path={path} item={role} />
              <Tags ui={ui} path={path} item={role} />
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-6" />
    </>
  );
}

export function Skills({ content, ui }: PartProps) {
  return (
    <>
      <div className="space-y-8">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`mb-3 text-xl ${TITLE}`}
            />
            {ui.isEditing ? (
              <ui.Text
                as="p"
                path={`skills.${index}.items`}
                value={group.items.join(', ')}
                label="Skills, separated by commas"
                placeholder="Skills, separated by commas"
              />
            ) : (
              <TagList items={group.items.filter((item) => item.trim() !== '')} />
            )}
          </div>
        ))}
      </div>
      <ui.AddItem list="skills" label="Add skill group" className="mt-6" />
    </>
  );
}

export function Schools({ content, ui }: PartProps) {
  return (
    <>
      <ol className="space-y-7">
        {content.education.map((item, index) => {
          const path = `education.${index}`;
          return (
            <li key={item.id} className="group relative">
              <ui.ItemActions list="education" index={index} label="entry" />
              <h3 className={`text-[clamp(1.3rem,1.9cqi,1.8rem)] text-balance ${TITLE}`}>
                <ui.Text
                  path={`${path}.qualification`}
                  value={item.qualification}
                  label="Qualification"
                  placeholder="Qualification"
                />
              </h3>
              <p className={`mt-2 flex flex-wrap gap-x-3 ${MUTED}`}>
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

export function Contact({ content, ui }: PartProps) {
  const mailto = getMailto(content);
  return (
    <>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="text-[1.15rem] leading-relaxed text-pretty"
      />
      <p
        className={`mt-4 text-[clamp(1.15rem,1.9cqi,1.7rem)] [overflow-wrap:anywhere] empty:hidden ${TITLE}`}
      >
        {ui.isEditing ? (
          <ui.Text
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
          />
        ) : mailto ? (
          <a href={mailto} className={`${LINK} ${FOCUS}`}>
            {content.basics.email}
          </a>
        ) : null}
      </p>
      <MessageBox ui={ui} name={content.basics.name} Send={FoldSend} look={MESSAGE_LOOK} className="mt-8" />
      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-lg">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink ui={ui} path={`basics.links.${index}`} link={link} className={`${LINK} ${FOCUS}`} />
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

export const TITLES: Record<Exclude<SectionId, 'about'>, string> = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Get in touch',
};
