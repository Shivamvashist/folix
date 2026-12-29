import type { PortfolioContent } from '@folix/schema';

import { MessageBox } from '../message/message-box';
import { StampSend } from '../message/stamp-send';
import { EditableLink, getMailto, toItemKey } from '../parts';
import type { TemplateUi } from '../types';
import { MESSAGE_LOOK, MONO, MUTED, SERIF } from './style';
import { fitLongestWord } from '../fit-name';
import { type CSSProperties, type ReactNode } from 'react';

/**
 * The printed side of Deck's cards. Each card has a corner mark (its number and suit) at the top
 * left, the same mark upside down at the bottom right, and its content in between.
 */

type FaceProps = { content: PortfolioContent; ui: TemplateUi };

export function CardLayout({
  number,
  glyph,
  kind,
  actions,
  children,
}: {
  number: string;
  glyph: string;
  kind: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const mark = (
    <span className="flex flex-col items-center leading-none">
      <span className={`${SERIF} text-[1.6rem] lining-nums`}>{number}</span>
      <span
        aria-hidden="true"
        className="mt-1 text-sm text-(--t-accent-text) group-data-[tone=accent]/card:text-current"
      >
        {glyph}
      </span>
    </span>
  );
  return (
    <div className="group relative flex min-h-[26rem] flex-col p-6 @2xl:min-h-[31rem] @2xl:p-9">
      {actions}
      <div className="flex items-start justify-between gap-4">
        {mark}
        <span className={`pt-1 ${MONO} opacity-60`}>{kind}</span>
      </div>
      <div className="mt-6 flex-1 @2xl:px-6">{children}</div>
      <div aria-hidden="true" className="mt-8 flex justify-end">
        <span className="rotate-180">{mark}</span>
      </div>
    </div>
  );
}

const PILL =
  'inline-flex h-9 items-center rounded-full border border-current/15 px-4 text-sm transition-colors hover:border-current/50';

function LinkRow({ content, ui }: FaceProps) {
  return (
    <ul className="mt-8 flex flex-wrap gap-2">
      {content.basics.links.map((link, index) => (
        <li key={link.id} className="group/link relative">
          <EditableLink ui={ui} path={`basics.links.${index}`} link={link} className={PILL} suffix=" ↗" />
          <ui.ItemActions
            list="basics.links"
            index={index}
            label="link"
            className="group-hover/link:opacity-100"
          />
        </li>
      ))}
      <li>
        <ui.AddItem list="basics.links" label="Add link" />
      </li>
    </ul>
  );
}

export function IntroFace({ content, ui }: FaceProps) {
  const { basics } = content;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  return (
    <div style={{ '--fit': fitLongestWord(basics.name, 0.78, 68, 33) } as CSSProperties} className="relative">
      {ui.isEditing || basics.availability.trim() ? (
        <p className="-mt-2 mb-6 ml-auto w-fit rotate-[-7deg] rounded-md border-[3px] border-double border-(--t-accent-text) px-3 py-1.5 text-(--t-accent-text) opacity-85 @2xl:-mt-4">
          <ui.Text
            path="basics.availability"
            value={basics.availability}
            label="Availability"
            placeholder="Open to new work"
            className={`${MONO} font-semibold`}
          />
        </p>
      ) : null}
      <ui.Text
        as="h1"
        path="basics.name"
        value={basics.name}
        label="Name"
        placeholder="Your name"
        className={`${SERIF} text-[length:min(var(--fit),clamp(2.75rem,9cqi,5.25rem))] leading-[0.95] tracking-[-0.02em]`}
      />
      <p className={`mt-4 flex flex-wrap gap-x-3 gap-y-1 ${MONO} ${MUTED}`}>
        <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
        <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
      </p>
      <ui.Text
        as="p"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className="mt-8 text-[1.45rem] leading-snug text-balance"
      />
      {isAboutVisible ? (
        <ui.Text
          as="p"
          path="basics.bio"
          value={basics.bio.text}
          label="About you"
          placeholder="A short paragraph about you and how you work"
          className={`mt-5 leading-relaxed ${MUTED}`}
        />
      ) : null}
      <LinkRow content={content} ui={ui} />
    </div>
  );
}

export function SkillsFace({ content, ui }: FaceProps) {
  return (
    <div>
      <h2 className={`${SERIF} text-4xl`}>What I work with</h2>
      <div className="mt-8 space-y-7">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group/skill relative">
            <ui.ItemActions
              list="skills"
              index={index}
              label="skill group"
              className="group-hover/skill:opacity-100"
            />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`${MONO} ${MUTED}`}
            />
            {ui.isEditing ? (
              <ui.Text
                as="p"
                path={`skills.${index}.items`}
                value={group.items.join(', ')}
                label="Skills, separated by commas"
                placeholder="Skills, separated by commas"
                className="mt-3"
              />
            ) : (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {group.items.map((item, at) => (
                  <li
                    key={toItemKey(item, at)}
                    className="rounded-lg border border-current/15 bg-white/60 px-2.5 py-1 text-sm"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <ui.AddItem list="skills" label="Add skill group" className="mt-6" />
    </div>
  );
}

export function EducationFace({ content, ui }: FaceProps) {
  return (
    <div>
      <h2 className={`${SERIF} text-4xl`}>Where I learned</h2>
      <ol className="mt-8 space-y-6">
        {content.education.map((item, index) => (
          <li key={item.id} className="group/edu relative">
            <ui.ItemActions
              list="education"
              index={index}
              label="entry"
              className="group-hover/edu:opacity-100"
            />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`${MONO} ${MUTED}`}
            />
            <ui.Text
              as="h3"
              path={`education.${index}.qualification`}
              value={item.qualification}
              label="Qualification"
              placeholder="Qualification"
              className={`mt-1 ${SERIF} text-2xl`}
            />
            <ui.Text
              as="p"
              path={`education.${index}.school`}
              value={item.school}
              label="School"
              placeholder="School"
              className={MUTED}
            />
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </div>
  );
}

export function ContactFace({ content, ui }: FaceProps) {
  const mailto = getMailto(content);
  return (
    <div>
      <ui.Text
        as="h2"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className={`${SERIF} text-[clamp(2.1rem,6cqi,3.4rem)] leading-[1.05] text-balance`}
      />
      {ui.isEditing ? (
        <p className="mt-8 text-xl">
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
          className="group/mail mt-8 inline-flex min-h-13 max-w-full items-center gap-3 rounded-full bg-[oklch(0.2_0.014_70)] py-2 pr-2 pl-6 font-medium break-all text-white transition-transform hover:-translate-y-0.5"
        >
          {content.basics.email}
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 transition-transform group-hover/mail:translate-x-0.5"
          >
            &rarr;
          </span>
        </a>
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={StampSend}
        look={MESSAGE_LOOK}
        className="mt-8 max-w-xl"
      />
      <LinkRow content={content} ui={ui} />
    </div>
  );
}
