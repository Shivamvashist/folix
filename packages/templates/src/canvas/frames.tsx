import type { PortfolioContent } from '@folix/schema';

import { MessageBox } from '../message/message-box';
import { PullSend } from '../message/pull-send';
import { EditableLink, getMailto, isBetween } from '../parts';
import type { TemplateUi } from '../types';
import { Frame } from './frame';
import { INK_LINE, INK_MUTED, MESSAGE_LOOK, MONO_LABEL } from './style';
import { fitLongestWord } from '../fit-name';
import { type CSSProperties } from 'react';

/** The frames that are not a project or a role: intro, about, skills, education, contact. */

type FrameContentProps = { content: PortfolioContent; ui: TemplateUi };

function getInitials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .map((part) => [...part][0] ?? '')
    .join('');
  return [...letters].slice(0, 2).join('').toUpperCase() || 'F';
}

export function IntroFrame({ content, ui }: FrameContentProps) {
  const { basics } = content;
  return (
    <Frame id="intro" label="Intro" width={660}>
      {/* A comment pinned to the frame, the way a design tool shows a note from a person. */}
      {ui.isEditing || basics.availability.trim() ? (
        <div className="absolute -top-7 right-4 flex rotate-[2.5deg] items-start gap-2 @3xl:-right-10">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full rounded-bl-none bg-(--t-accent) text-xs font-bold text-(--t-on-accent) shadow-lg">
            {getInitials(basics.name)}
          </span>
          <span className="max-w-56 rounded-xl bg-white px-3 py-2 text-sm leading-snug text-[oklch(0.18_0.01_270)] shadow-lg ring-1 ring-black/5">
            <ui.Text
              path="basics.availability"
              value={basics.availability}
              label="Availability"
              placeholder="Open to new work"
            />
          </span>
        </div>
      ) : null}

      <div style={{ '--fit': fitLongestWord(basics.name, 0.86, 74, 36) } as CSSProperties}>
        <p className={`flex flex-wrap gap-x-2 ${MONO_LABEL} ${INK_MUTED}`}>
          <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
          {isBetween(ui, basics.role, basics.location) ? <span aria-hidden="true">·</span> : null}
          <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
        </p>
        <ui.Text
          as="h1"
          path="basics.name"
          value={basics.name}
          label="Name"
          placeholder="Your name"
          className="mt-4 block font-title text-[length:min(var(--fit),clamp(3rem,13cqi,6.25rem))] leading-[0.88] font-semibold tracking-[-0.055em] @3xl:text-[length:min(var(--fit),6.25rem)]"
        />
      </div>
      <ui.Text
        as="p"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className="mt-7 max-w-[30ch] text-2xl leading-snug tracking-tight text-balance"
      />
      <ul className="mt-8 flex flex-wrap gap-2">
        {basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              suffix=" ↗"
              className={`inline-block rounded-full border px-3.5 py-1.5 text-sm transition-colors hover:bg-(--t-accent) hover:text-(--t-on-accent) ${INK_LINE}`}
            />
            <ui.ItemActions list="basics.links" index={index} label="link" />
          </li>
        ))}
        <li>
          <ui.AddItem list="basics.links" label="Add link" />
        </li>
      </ul>
    </Frame>
  );
}

export function AboutFrame({ content, ui }: FrameContentProps) {
  return (
    <Frame id="about" label="About" width={500}>
      <p className={`${MONO_LABEL} ${INK_MUTED}`}>A little about me</p>
      <ui.Text
        as="p"
        path="basics.bio"
        value={content.basics.bio.text}
        label="About you"
        placeholder="A short paragraph about you and how you work"
        className="mt-4 text-xl leading-relaxed tracking-tight"
      />
    </Frame>
  );
}

const STICKY_TILT = ['-rotate-[2.5deg]', 'rotate-[1.8deg]', '-rotate-[1deg]', 'rotate-[2.6deg]'];

/** Skills as sticky notes stuck straight onto the board, each one tilted a little. */
export function SkillsFrame({ content, ui }: FrameContentProps) {
  return (
    <Frame id="skills" label="Skills" width={560} variant="bare">
      <dl className="grid gap-5 @3xl:grid-cols-2">
        {content.skills.map((group, index) => (
          <div
            key={group.id}
            className={`group relative min-h-44 bg-(--t-accent) p-5 text-(--t-on-accent) shadow-[0_24px_40px_-24px_oklch(0_0_0/0.8)] transition-transform duration-300 hover:scale-[1.03] hover:rotate-0 ${STICKY_TILT[index % STICKY_TILT.length]}`}
          >
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="dt"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className="font-hand text-3xl leading-none"
            />
            <ui.Text
              as="dd"
              path={`skills.${index}.items`}
              value={group.items.join(', ')}
              label="Skills, separated by commas"
              placeholder="Skills, separated by commas"
              className="mt-3 text-[0.95rem] leading-relaxed font-medium"
            />
          </div>
        ))}
      </dl>
      <ui.AddItem list="skills" label="Add skill group" className="mt-5 text-white" />
    </Frame>
  );
}

export function EducationFrame({ content, ui }: FrameContentProps) {
  return (
    <Frame id="education" label="Education" width={460}>
      <ol className="space-y-6">
        {content.education.map((item, index) => (
          <li key={item.id} className="group relative">
            <ui.ItemActions list="education" index={index} label="entry" />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`${MONO_LABEL} ${INK_MUTED}`}
            />
            <ui.Text
              as="h3"
              path={`education.${index}.qualification`}
              value={item.qualification}
              label="Qualification"
              placeholder="Qualification"
              className="mt-1.5 font-title text-xl font-semibold tracking-tight"
            />
            <ui.Text
              as="p"
              path={`education.${index}.school`}
              value={item.school}
              label="School"
              placeholder="School"
              className={INK_MUTED}
            />
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </Frame>
  );
}

export function ContactFrame({ content, ui }: FrameContentProps) {
  const mailto = getMailto(content);
  return (
    <Frame id="contact" label="Contact" width={580}>
      <p className={`${MONO_LABEL} ${INK_MUTED}`}>Say hello</p>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="mt-4 font-title text-[2.4rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance"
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
          className="group/mail mt-8 flex items-center justify-between gap-4 rounded-2xl bg-(--t-accent) px-6 py-5 text-lg font-semibold text-(--t-on-accent) transition-transform duration-300 hover:-translate-y-0.5"
        >
          <span className="break-all">{content.basics.email}</span>
          <span
            aria-hidden="true"
            className="transition-transform duration-300 group-hover/mail:translate-x-1"
          >
            &rarr;
          </span>
        </a>
      ) : null}
      <MessageBox ui={ui} name={content.basics.name} Send={PullSend} look={MESSAGE_LOOK} className="mt-6" />
    </Frame>
  );
}

/** In the editor only: an empty slot that adds an item, so a list with nothing in it can grow. */
export function AddFrame({ ui, list, label }: { ui: TemplateUi; list: string; label: string }) {
  if (!ui.isEditing) return null;
  return (
    <div className="flex h-28 w-full items-center justify-center rounded-[18px] border border-dashed border-white/20 text-white @3xl:w-[540px]">
      <ui.AddItem list={list} label={label} />
    </div>
  );
}
