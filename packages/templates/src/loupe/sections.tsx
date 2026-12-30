import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { FoldSend } from '../message/fold-send';
import { MessageBox } from '../message/message-box';
import { EditableLink, getMailto, getVisibleSections, toAnchorId, toToolKey } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import { IndexEntry, type Mention } from './index-entry';
import { Magnified } from './magnified';
import { MicroRule } from './micro-rule';
import { FOCUS, LINKED, MESSAGE_LOOK, MUTED, TITLE } from './style';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

type LoupeSectionProps = { id: string; title: string; isStill: boolean; children: ReactNode };

export function LoupeSection({ id, title, isStill, children }: LoupeSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-28 @3xl:pt-40 ${SCROLL_TOP}`}>
      {isStill ? <hr className="border-(--ink)" /> : <MicroRule text={title} />}
      <h2 id={`${id}-title`} className={`mt-4 mb-14 text-xl leading-none @3xl:mb-20 ${TITLE}`}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Which pieces of work name this skill among their tools. Facts only: no match, no mention. */
function findMentions(skill: string, content: PortfolioContent): Mention[] {
  const key = toToolKey(skill);
  const sections = getVisibleSections(content);
  const has = (stack: readonly string[]) => stack.some((tool) => toToolKey(tool) === key);
  return [
    ...(sections.includes('projects') ? content.projects : [])
      .filter(({ stack }) => has(stack))
      .map(({ id, title }) => ({ targetId: toAnchorId('work', id), title: title.text.trim() || 'Untitled' })),
    ...(sections.includes('experience') ? content.experience : [])
      .filter(({ stack }) => has(stack))
      .map(({ id, company, role }) => ({ targetId: toAnchorId('role', id), title: company.trim() || role })),
  ];
}

/** Skills as the index at the back of a book. In the editor, one line per group. */
export function SkillIndex({ content, ui }: SectionProps) {
  return (
    <>
      <div className="space-y-14">
        {content.skills.map((group, index) => (
          <div
            key={group.id}
            className="group relative grid gap-x-[5cqi] gap-y-3 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
          >
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`text-lg @3xl:pt-2 ${MUTED}`}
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
              <ul>
                {group.items
                  .filter((item) => item.trim() !== '')
                  .map((item, at) => (
                    <IndexEntry key={`${item}-${at}`} mentions={findMentions(item, content)}>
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
      <ol className="space-y-10">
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
                className={`text-[clamp(1.4rem,2.5cqi,2.1rem)] leading-[1.1] text-balance ${TITLE}`}
              />
              <p className={`mt-2 flex flex-wrap gap-x-4 text-lg ${MUTED}`}>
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
        className={`max-w-[24ch] text-[clamp(1.9rem,4.6cqi,4.25rem)] leading-[1.02] text-balance ${TITLE}`}
      />
      <div className="mt-10">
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
            className={`inline-block max-w-full rounded-sm leading-tight ${email.length > 26 ? 'text-[clamp(1.1rem,2.2cqi,1.6rem)]' : 'text-[clamp(1.4rem,2.8cqi,2.25rem)] text-(--mark)'} ${TITLE} ${FOCUS}`}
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
