import type { Education, PortfolioContent } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { MessageBox } from '../message/message-box';
import { StampSend } from '../message/stamp-send';
import { EditableLink, getMailto } from '../parts';
import type { TemplateUi } from '../types';
import { SCROLL_TOP } from '../page';
import { SewnButton } from './sewn-button';
import { FOCUS, MESSAGE_LOOK, MUTED, SATIN, STITCHED, TITLE } from './style';

type SectionProps = { content: PortfolioContent; ui: TemplateUi };

export function WeftSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`pt-24 @3xl:pt-36 ${SCROLL_TOP}`}>
      <h2
        id={`${id}-title`}
        className={`mb-10 text-[clamp(2rem,4.6cqi,4.25rem)] leading-none @3xl:mb-14 ${TITLE}`}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

/** One accent dyed seven ways, light to dark, so a shade card never repeats itself in a row. */
const SHADES = [
  'var(--t-accent)',
  'color-mix(in oklab, var(--t-accent) 66%, oklch(0.25 0.03 265))',
  'color-mix(in oklab, var(--t-accent) 48%, white)',
  'oklch(0.25 0.03 265)',
  'color-mix(in oklab, var(--t-accent) 82%, oklch(0.25 0.03 265))',
  'color-mix(in oklab, var(--t-accent) 26%, white)',
  'color-mix(in oklab, var(--t-accent) 38%, oklch(0.25 0.03 265))',
];

/** Skills as a yarn shade card: a wound sample beside each name. In the editor, one line per group. */
export function ShadeCard({ content, ui }: SectionProps) {
  return (
    <>
      <div className="space-y-9">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`mb-3.5 ${MUTED}`}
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
              <ul className="flex flex-wrap gap-x-7 gap-y-3">
                {group.items
                  .filter((item) => item.trim() !== '')
                  .map((item, at) => (
                    <Hank key={`${item}-${at}`} shade={SHADES[(at + index * 2) % SHADES.length] ?? ''}>
                      {item}
                    </Hank>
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

/** A wound sample of yarn and its name. Resting on it lets the yarn run out under the name. */
export function Hank({ shade, children }: { shade: string; children: ReactNode }) {
  return (
    <li
      style={{ '--shade': shade } as CSSProperties}
      className="group/hank flex cursor-default items-center gap-2.5 text-lg"
    >
      <span
        aria-hidden="true"
        className="h-5 w-7 shrink-0 origin-left rounded-[3px] bg-(--shade) bg-[repeating-linear-gradient(97deg_in_srgb,oklch(1_0_0/0.34)_0_1px,transparent_1px_2px,oklch(0.25_0.03_265/0.2)_2px_3px)] shadow-[inset_0_2px_2px_oklch(1_0_0/0.35),inset_0_-3px_3px_oklch(0.25_0.03_265/0.25),0_1px_1px_oklch(0.25_0.03_265/0.25)] transition-transform duration-300 ease-out group-hover/hank:scale-x-75 motion-reduce:transition-none"
      />
      <span className="relative">
        {children}
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -left-4 h-[3px] w-[calc(100%+1rem)] origin-left scale-x-0 rounded-full bg-(--shade) shadow-[0_1px_1px_oklch(0.25_0.03_265/0.25)] transition-transform duration-300 ease-out group-hover/hank:scale-x-100 motion-reduce:transition-none"
        />
      </span>
    </li>
  );
}

/** The stitches that hold a label at a corner. */
function Stitches({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute h-[2.5px] w-4 rounded-full bg-(--t-accent-text) shadow-[0_1px_0_oklch(0.25_0.03_265/0.2)] ${className}`}
    />
  );
}

function CareLabel({ ui, item, index }: { ui: TemplateUi; item: Education; index: number }) {
  const path = `education.${index}`;
  return (
    <li className="group relative [perspective:50rem]">
      <ui.ItemActions list="education" index={index} label="entry" />
      <div
        className={`relative h-full origin-top rounded-[2px] px-7 pt-9 pb-8 shadow-[0_1px_1px_oklch(0.25_0.03_265/0.18),0_10px_18px_-6px_oklch(0.25_0.03_265/0.16)] transition-[transform,box-shadow] duration-300 ease-out motion-reduce:transition-none ${ui.isEditing ? '' : 'group-hover:[transform:rotateX(16deg)] group-hover:shadow-[0_1px_1px_oklch(0.25_0.03_265/0.14),0_26px_28px_-10px_oklch(0.25_0.03_265/0.22)]'} ${SATIN}`}
      >
        <Stitches className="top-3 left-6" />
        <Stitches className="top-3 right-6" />
        <ui.Text
          as="p"
          path={`${path}.qualification`}
          value={item.qualification}
          label="Qualification"
          placeholder="Qualification"
          className="text-xl leading-snug font-semibold tracking-tight text-balance"
        />
        <p className={`mt-2 flex flex-wrap gap-x-3 ${MUTED}`}>
          <ui.Text path={`${path}.school`} value={item.school} label="School" placeholder="School" />
          <ui.Text path={`${path}.period`} value={item.period} label="Period" placeholder="2016 to 2020" />
        </p>
      </div>
    </li>
  );
}

export function CareLabels({ content, ui }: SectionProps) {
  return (
    <>
      <ol className="grid gap-8 @3xl:grid-cols-2 @5xl:grid-cols-3">
        {content.education.map((item, index) => (
          <CareLabel key={item.id} ui={ui} item={item} index={index} />
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </>
  );
}

/** The words of the closing label: an invitation, the button to write, and where else to look. */
export function ContactLabel({ content, ui }: SectionProps) {
  const mailto = getMailto(content);
  return (
    <>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="max-w-2xl text-[clamp(1.25rem,2.4cqi,1.75rem)] leading-snug text-pretty"
      />
      <div className="mt-9">
        {ui.isEditing ? (
          <ui.Text
            as="p"
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
            className="text-xl font-semibold"
          />
        ) : mailto ? (
          <SewnButton href={mailto}>
            <span className="min-w-0 pr-6">
              <span className={`block text-[clamp(1.25rem,2.6cqi,1.75rem)] leading-tight ${TITLE}`}>
                Write to me
              </span>
              <span className={`mt-1 block break-all ${MUTED}`}>{content.basics.email}</span>
            </span>
          </SewnButton>
        ) : null}
      </div>
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={StampSend}
        look={MESSAGE_LOOK}
        className="mt-12 max-w-xl"
      />
      <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-lg">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className={`${STITCHED} ${FOCUS}`}
              suffix=" ↗"
            />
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
