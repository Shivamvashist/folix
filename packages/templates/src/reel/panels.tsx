import type { PortfolioContent } from '@folix/schema';

import { MessageBox } from '../message/message-box';
import { SignalSend } from '../message/signal-send';
import { EditableLink, getMailto } from '../parts';
import type { TemplateUi } from '../types';
import { toWave } from './clips';
import { DISPLAY, FAINT, LINE, MESSAGE_LOOK, MONO, MUTED, TITLE } from './style';

/** The viewer's other panels: the title card, the skills mix, education and the end card. */

type PanelProps = { content: PortfolioContent; ui: TemplateUi };

const PILL = `inline-flex h-9 items-center rounded-full border px-4 text-sm transition-colors hover:border-(--t-accent) hover:text-(--t-accent-text) ${LINE}`;

function Links({ content, ui }: PanelProps) {
  return (
    <ul className="mt-10 flex flex-wrap gap-2">
      {content.basics.links.map((link, index) => (
        <li key={link.id} className="group relative">
          <EditableLink ui={ui} path={`basics.links.${index}`} link={link} className={PILL} suffix=" ↗" />
          <ui.ItemActions list="basics.links" index={index} label="link" />
        </li>
      ))}
      <li>
        <ui.AddItem list="basics.links" label="Add link" />
      </li>
    </ul>
  );
}

export function IntroPanel({ content, ui }: PanelProps) {
  const { basics } = content;
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  return (
    <div>
      <p className={`flex flex-wrap gap-x-3 gap-y-1 ${MONO} ${FAINT}`}>
        <span className="text-(--t-accent-text)">Now showing</span>
        <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
      </p>
      <ui.Text
        as="h1"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className={`mt-5 ${DISPLAY} text-[clamp(2.4rem,6.6cqi,5.75rem)] leading-[0.95] text-balance`}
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
      <Links content={content} ui={ui} />
    </div>
  );
}

/** Each skill group is a channel on a mixing desk, with a level meter drawn from its skills. */
export function SkillsPanel({ content, ui }: PanelProps) {
  return (
    <div>
      <h2 className={TITLE}>The mix</h2>
      <ul className="mt-10 space-y-3">
        {content.skills.map((group, index) => (
          <li
            key={group.id}
            className={`group relative grid gap-x-6 gap-y-2 rounded-xl border p-4 @3xl:grid-cols-[11rem_1fr] ${LINE}`}
          >
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="flex h-6 items-end gap-0.5">
                {toWave(group.items.slice(0, 8)).map((level, bar) => (
                  <span
                    key={bar}
                    style={{ height: `${Math.round(level * 100)}%` }}
                    className="w-1 rounded-full bg-(--t-accent)"
                  />
                ))}
              </span>
              <ui.Text
                path={`skills.${index}.group`}
                value={group.group}
                label="Skill group name"
                placeholder="Group name"
                className={`${MONO} ${MUTED}`}
              />
            </div>
            <ui.Text
              as="p"
              path={`skills.${index}.items`}
              value={group.items.join(ui.isEditing ? ', ' : ' · ')}
              label="Skills, separated by commas"
              placeholder="Skills, separated by commas"
              className="text-lg"
            />
          </li>
        ))}
      </ul>
      <ui.AddItem list="skills" label="Add skill group" className="mt-6" />
    </div>
  );
}

export function EducationPanel({ content, ui }: PanelProps) {
  return (
    <div>
      <h2 className={TITLE}>Training</h2>
      <ol className={`mt-10 border-t ${LINE}`}>
        {content.education.map((item, index) => (
          <li
            key={item.id}
            className={`group relative grid gap-x-8 gap-y-1 border-b py-5 @3xl:grid-cols-[10rem_1fr] ${LINE}`}
          >
            <ui.ItemActions list="education" index={index} label="entry" />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`pt-1.5 ${MONO} ${FAINT}`}
            />
            <div>
              <ui.Text
                as="h3"
                path={`education.${index}.qualification`}
                value={item.qualification}
                label="Qualification"
                placeholder="Qualification"
                className={`${DISPLAY} text-2xl`}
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
      <ui.Text
        as="h2"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className={TITLE}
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
          className="group/mail mt-10 inline-flex min-h-14 max-w-full items-center gap-4 rounded-full bg-(--t-accent) py-2 pr-2 pl-6 text-lg font-semibold break-all text-(--t-on-accent)"
        >
          {content.basics.email}
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black/15 transition-transform duration-300 group-hover/mail:translate-x-1"
          >
            &rarr;
          </span>
        </a>
      ) : null}
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={SignalSend}
        look={MESSAGE_LOOK}
        className="mt-8 max-w-xl"
      />
      <Links content={content} ui={ui} />
    </div>
  );
}
