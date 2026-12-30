import type { AiText, Education, Experience, PortfolioContent, Project } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { MessageBox } from '../message/message-box';
import { StampSend } from '../message/stamp-send';
import { EditableLink, getMailto, ProjectLink, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import { PushButton } from './push-button';
import { CARVED, FOCUS, MESSAGE_LOOK, MUTED, RAISED, TITLE } from './style';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

/** Every section starts the same way: a large plain title and a lot of wall. */
export function AlcoveSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-24 @3xl:pt-36 ${SCROLL_TOP}`}>
      <h2
        id={`${id}-title`}
        className={`mb-10 text-[clamp(2rem,5cqi,3.25rem)] leading-none @3xl:mb-14 ${TITLE}`}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Points with a small dimple for a bullet. */
function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: readonly AiText[] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="space-y-3">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3.5 leading-relaxed">
              <span aria-hidden="true" className={`mt-[0.5em] size-2.5 shrink-0 rounded-full ${CARVED}`} />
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
    <p className={`mt-6 flex flex-wrap gap-x-2 text-[0.95rem] ${MUTED}`}>
      <ui.Text
        path={`${path}.stackLabel`}
        value={item.stackLabel}
        label="Name of the stack line"
        placeholder="Made with"
        className="font-medium text-[oklch(0.27_0.025_50)]"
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

/** What comes out of a niche: the points, any longer parts of the story, tools and the link. */
export function ProjectStory({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <>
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
            className="font-alcove text-lg font-semibold"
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
        className={`mt-7 inline-block rounded-full px-5 py-2.5 font-medium transition-transform hover:translate-y-0.5 ${RAISED} ${FOCUS}`}
      />
    </>
  );
}

/** Roles as thick steps going down the wall. Each gives a little under the pointer. */
export function Steps({ content, ui }: SectionProps) {
  const last = content.experience.length - 1;
  return (
    <>
      <ol className="space-y-9">
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <li
              key={job.id}
              style={{ '--step': Math.min(index, 4), '--rest': Math.min(last - index, 4) } as CSSProperties}
              className="group relative pb-3.5 @3xl:mr-[calc(var(--rest)*2.75rem)] @3xl:ml-[calc(var(--step)*2.75rem)]"
            >
              {/* The thickness of the step. It stays where it is: only the face above it goes down. */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-12 bottom-0 rounded-[2rem] bg-[color-mix(in_oklch,var(--wall),oklch(0.5_0.06_50)_26%)] shadow-(--raise)"
              />
              <ui.ItemActions list="experience" index={index} label="role" />
              <div
                className={`relative grid rounded-[2rem] bg-(--lit) p-6 shadow-[inset_calc(var(--lx)*1.5px)_1.5px_0_oklch(1_0_0/0.75)] transition-[translate] duration-200 @3xl:p-9 ${ui.isEditing ? '' : 'group-hover:translate-y-1.5 motion-reduce:transition-none'} gap-x-10 gap-y-5 @3xl:grid-cols-[15rem_minmax(0,1fr)]`}
              >
                <div>
                  <h3 className="font-alcove text-2xl leading-tight font-semibold tracking-tight">
                    <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                  </h3>
                  <ui.Text
                    as="p"
                    path={`${path}.company`}
                    value={job.company}
                    label="Company"
                    placeholder="Company"
                    className="mt-1.5 font-medium"
                  />
                  <ui.Text
                    as="p"
                    path={`${path}.period`}
                    value={job.period}
                    label="Period"
                    placeholder="2022 to now"
                    className={`text-[0.95rem] ${MUTED}`}
                  />
                </div>
                <div>
                  <Points ui={ui} path={path} items={job.highlights} />
                  <Stack ui={ui} path={path} item={job} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-8" />
    </>
  );
}

/** Skills as keys that press in under the pointer. In the editor, one line per group. */
export function Keys({ content, ui }: SectionProps) {
  return (
    <>
      <div className="grid gap-x-10 gap-y-12 @3xl:grid-cols-2">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`mb-4 font-medium ${MUTED}`}
            />
            {ui.isEditing ? (
              <ui.Text
                as="p"
                path={`skills.${index}.items`}
                value={group.items.join(', ')}
                label="Skills, separated by commas"
                placeholder="Skills, separated by commas"
                className="text-lg"
              />
            ) : (
              <ul className="flex flex-wrap gap-3">
                {group.items
                  .filter((item) => item.trim() !== '')
                  .map((item, at) => (
                    <KeyCap key={`${item}-${at}`}>{item}</KeyCap>
                  ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <ui.AddItem list="skills" label="Add skill group" className="mt-6" />
    </>
  );
}

/** One key. Purely tactile: it is a list item, not a control. */
export function KeyCap({ children }: { children: ReactNode }) {
  return (
    <li
      className={`cursor-default rounded-2xl px-5 py-3 font-alcove text-lg font-medium transition-[translate,box-shadow,background-color] duration-150 hover:translate-y-0.5 hover:bg-(--hollow) hover:shadow-(--carve) motion-reduce:transition-none ${RAISED}`}
    >
      {children}
    </li>
  );
}

function Plaque({ ui, item, index }: { ui: TemplateUi; item: Education; index: number }) {
  const path = `education.${index}`;
  return (
    <li className={`group relative rounded-[1.75rem] p-7 ${CARVED}`}>
      <ui.ItemActions list="education" index={index} label="entry" />
      <ui.Text
        as="p"
        path={`${path}.qualification`}
        value={item.qualification}
        label="Qualification"
        placeholder="Qualification"
        className="font-alcove text-xl leading-snug font-semibold tracking-tight"
      />
      <p className={`mt-1.5 flex flex-wrap gap-x-3 ${MUTED}`}>
        <ui.Text path={`${path}.school`} value={item.school} label="School" placeholder="School" />
        <ui.Text path={`${path}.period`} value={item.period} label="Period" placeholder="2016 to 2020" />
      </p>
    </li>
  );
}

export function Plaques({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="grid gap-6 @3xl:grid-cols-2">
        {content.education.map((item, index) => (
          <Plaque key={item.id} ui={ui} item={item} index={index} />
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </>
  );
}

export function ContactWall({ content, ui }: SectionProps) {
  const mailto = getMailto(content);
  return (
    <div className="max-w-3xl">
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="text-[clamp(1.35rem,3cqi,1.75rem)] leading-snug text-pretty"
      />
      <div className="mt-8">
        {ui.isEditing ? (
          <ui.Text
            as="p"
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
            className="font-alcove text-2xl font-semibold"
          />
        ) : mailto ? (
          <PushButton href={mailto}>Say hello</PushButton>
        ) : null}
      </div>
      {mailto && !ui.isEditing ? <p className={`mt-7 break-all ${MUTED}`}>{content.basics.email}</p> : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={StampSend}
        look={MESSAGE_LOOK}
        className="mt-10 max-w-xl"
      />
      <ul className="mt-8 flex flex-wrap gap-3">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className={`inline-block rounded-full px-5 py-2.5 font-medium transition-transform hover:translate-y-0.5 ${RAISED} ${FOCUS}`}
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
