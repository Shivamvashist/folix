import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { FoldSend } from '../message/fold-send';
import { MessageBox } from '../message/message-box';
import { EditableLink, getMailto, toToolKey } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import type { Frame } from './frames';
import { IndexEntry, type Mention } from './index-entry';
import { Magnified } from './magnified';
import { FOCUS, LINKED, MESSAGE_LOOK, MUTED, TITLE } from './style';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

export function LoupeSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      {...(id === 'projects' || id === 'experience' ? {} : { 'data-frame': '' })}
      aria-labelledby={`${id}-title`}
      className={`pt-20 @3xl:pt-28 ${SCROLL_TOP}`}
    >
      <h2
        id={`${id}-title`}
        className={`mb-9 border-t border-(--rule) pt-4 text-lg leading-none @3xl:mb-12 ${TITLE}`}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Which frames name this skill among their tools. Facts only: no match, no number. */
function findMentions(skill: string, frames: readonly Frame[]): Mention[] {
  const key = toToolKey(skill);
  return frames.flatMap(({ tools, targetId, title }, index) =>
    tools.includes(key) ? [{ index, targetId, title }] : [],
  );
}

/** Skills as the index at the back of a book. In the editor, one line per group. */
export function SkillIndex({ content, ui, frames }: SectionProps & { frames: readonly Frame[] }) {
  return (
    <>
      <div className="space-y-10">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`mb-2 ${MUTED}`}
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
              <ul className="gap-x-12 text-lg @2xl:columns-2">
                {group.items
                  .filter((item) => item.trim() !== '')
                  .map((item, at) => (
                    <IndexEntry key={`${item}-${at}`} mentions={findMentions(item, frames)}>
                      {item}
                    </IndexEntry>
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

export function Schooling({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="space-y-6">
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
                className="text-xl leading-snug font-bold tracking-tight text-balance"
              />
              <p className={`mt-0.5 flex flex-wrap gap-x-4 ${MUTED}`}>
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

export function Contact({ content, ui }: SectionProps) {
  const mailto = getMailto(content);
  const email = content.basics.email.trim();
  return (
    <>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="max-w-xl text-xl leading-snug text-pretty"
      />
      <div className="mt-7">
        {ui.isEditing ? (
          <ui.Text
            as="p"
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
            className={`text-2xl ${TITLE}`}
          />
        ) : mailto ? (
          <a
            href={mailto}
            className={`inline-block max-w-full rounded-sm leading-tight ${email.length > 26 ? 'text-[clamp(1.1rem,2.2cqi,1.6rem)]' : 'text-[clamp(1.6rem,3.6cqi,2.75rem)]'} ${TITLE} ${FOCUS}`}
          >
            <Magnified text={email} />
          </a>
        ) : null}
      </div>
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={FoldSend}
        look={MESSAGE_LOOK}
        className="mt-9 max-w-xl"
      />
      <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-lg">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink ui={ui} path={`basics.links.${index}`} link={link} className={LINKED} suffix=" ↗" />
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
