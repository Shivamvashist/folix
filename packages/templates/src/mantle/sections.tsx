import type { PortfolioContent } from '@folix/schema';

import { SCROLL_TOP } from '../page';
import { EditableLink, getMailto, isBetween, toAnchorId, toItemKey, visiblePoints } from '../parts';
import type { TemplateUi } from '../types';
import { Audience, RingGroup, RoleItem } from './marks';
import { COLUMN, FOCUS, LINK, MUTED, SECTION_TITLE, SIDES, TITLE, VIEW, WORDS } from './style';
import { Tools } from './work';

type SectionProps = { content: PortfolioContent; ui: TemplateUi; title: string };

/** Every role read is one more piece of the armour. */
export function Roles({ content, ui, title }: SectionProps) {
  return (
    <section
      id="experience"
      aria-label={title}
      data-place="armour"
      data-side="right"
      className={`${SIDES} ${VIEW} @4xl:py-[40svh] ${SCROLL_TOP}`}
    >
      <div data-words="" className={`${WORDS} ${COLUMN.right}`}>
        <h2 className={SECTION_TITLE}>{title}</h2>
        <ol className="mt-12 space-y-14 @4xl:mt-[14svh] @4xl:space-y-[16svh]">
          {content.experience.map((role, index) => {
            const path = `experience.${index}`;
            return (
              <RoleItem key={role.id} id={toAnchorId('role', role.id)} index={index} className={SCROLL_TOP}>
                <ui.ItemActions list="experience" index={index} label="role" />
                <ui.Text
                  as="p"
                  path={`${path}.period`}
                  value={role.period}
                  label="Period"
                  placeholder="2022 to now"
                  className={`mb-2 text-[1.0625rem] ${MUTED}`}
                />
                <h3 className={`text-[clamp(1.9rem,3.1cqi,3rem)] text-balance ${TITLE}`}>
                  <ui.Text path={`${path}.role`} value={role.role} label="Role" placeholder="Role" />
                  {isBetween(ui, role.role, role.company) ? ', ' : null}
                  <ui.Text
                    path={`${path}.company`}
                    value={role.company}
                    label="Company"
                    placeholder="Company"
                  />
                </h3>
                <ul className="mt-5 space-y-3">
                  {visiblePoints(ui, role.highlights).map(({ item, index: at }) => (
                    <li key={at} className="group relative leading-relaxed text-pretty">
                      <ui.Text
                        path={`${path}.highlights.${at}`}
                        value={item.text}
                        label="Point"
                        placeholder="What you did and what came of it"
                      />
                      <ui.ItemActions list={`${path}.highlights`} index={at} label="point" />
                    </li>
                  ))}
                </ul>
                <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-3" />
                <Tools ui={ui} path={path} item={role} />
              </RoleItem>
            );
          })}
        </ol>
        <ui.AddItem list="experience" label="Add role" className="mt-8" />
      </div>
    </section>
  );
}

export function Skills({ content, ui, title }: SectionProps) {
  return (
    <section
      id="skills"
      aria-label={title}
      data-place="rings"
      data-side="left"
      className={`flex flex-col justify-center ${SIDES} ${VIEW} @4xl:py-[40svh] ${SCROLL_TOP}`}
    >
      <div data-words="" className={`${WORDS} ${COLUMN.left}`}>
        <h2 className={SECTION_TITLE}>{title}</h2>
        <div className="mt-10 @4xl:mt-14">
          {content.skills.map((group, index) => (
            <RingGroup key={group.id} index={index}>
              <ui.ItemActions list="skills" index={index} label="skill group" />
              <ui.Text
                as="h3"
                path={`skills.${index}.group`}
                value={group.group}
                label="Skill group name"
                placeholder="Group name"
                className={`text-[clamp(1.6rem,2.2cqi,2.1rem)] text-balance ${TITLE}`}
              />
              {ui.isEditing ? (
                <ui.Text
                  as="p"
                  path={`skills.${index}.items`}
                  value={group.items.join(', ')}
                  label="Skills, separated by commas"
                  placeholder="Skills, separated by commas"
                  className="mt-3 text-lg leading-relaxed"
                />
              ) : (
                <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[1.0625rem]">
                  {group.items
                    .filter((item) => item.trim() !== '')
                    .map((item, at) => (
                      <li
                        key={toItemKey(item, at)}
                        className="transition-[color,text-shadow] duration-300 hover:text-(--light) hover:[text-shadow:0_0_18px_var(--light)] motion-reduce:transition-none"
                      >
                        {item}
                      </li>
                    ))}
                </ul>
              )}
            </RingGroup>
          ))}
        </div>
        <ui.AddItem list="skills" label="Add skill group" className="mt-8" />
      </div>
    </section>
  );
}

export function Schools({ content, ui, title }: SectionProps) {
  return (
    <section
      id="education"
      aria-label={title}
      data-place="study"
      data-side="right"
      className={`flex flex-col justify-center ${SIDES} ${VIEW} @4xl:py-[40svh] ${SCROLL_TOP}`}
    >
      <div data-words="" className={`${WORDS} ${COLUMN.right}`}>
        <h2 className={SECTION_TITLE}>{title}</h2>
        <ol className="mt-10 space-y-9 @4xl:mt-14">
          {content.education.map((item, index) => {
            const path = `education.${index}`;
            return (
              <li key={item.id} className="group group/school relative flex items-center gap-6">
                <Window />
                <div className="min-w-0">
                  <ui.ItemActions list="education" index={index} label="entry" />
                  <h3 className={`text-[clamp(1.6rem,2.3cqi,2.2rem)] text-balance ${TITLE}`}>
                    <ui.Text
                      path={`${path}.qualification`}
                      value={item.qualification}
                      label="Qualification"
                      placeholder="Qualification"
                    />
                  </h3>
                  <p className={`mt-2.5 flex flex-wrap gap-x-4 ${MUTED}`}>
                    <ui.Text
                      path={`${path}.school`}
                      value={item.school}
                      label="School"
                      placeholder="School"
                    />
                    <ui.Text
                      path={`${path}.period`}
                      value={item.period}
                      label="Period"
                      placeholder="2016 to 2020"
                    />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <ui.AddItem list="education" label="Add education" className="mt-8" />
      </div>
    </section>
  );
}

/** A window of the hall, small, in which somebody lights a candle when you come near. */
function Window() {
  return (
    <svg viewBox="0 0 44 72" aria-hidden="true" className="w-11 shrink-0 overflow-visible">
      <path
        d="M3 71V29C3 17 12 7 22 1c10 6 19 16 19 28v42Z"
        className="fill-(--light) opacity-12 transition-opacity duration-700 group-hover/school:opacity-75 motion-reduce:transition-none"
      />
      <path
        d="M3 71V29C3 17 12 7 22 1c10 6 19 16 19 28v42ZM22 71V30M3 42c0-7 4-12 9.500-16C18 30 22 35 22 42c0-7 4-12 9.500-16C37 30 41 35 41 42M3 56h38"
        fill="none"
        stroke="var(--gilt)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function Contact({ content, ui, title }: SectionProps) {
  const mailto = getMailto(content);
  return (
    <section
      id="contact"
      aria-label={title}
      data-place="audience"
      data-side="left"
      className={`flex flex-col justify-center pb-16 ${SIDES} ${VIEW} @4xl:pt-[40svh] @4xl:pb-[14svh] ${SCROLL_TOP}`}
    >
      <div data-words="" className={`${WORDS} ${COLUMN.left}`}>
        <h2 className={SECTION_TITLE}>{title}</h2>
        <ui.Text
          as="p"
          path="contact.invitation"
          value={content.contact.invitation}
          label="Invitation to get in touch"
          placeholder="Why should someone get in touch?"
          className="mt-6 max-w-[34em] text-[1.15rem] leading-relaxed text-pretty"
        />
        <Audience ui={ui} name={content.basics.name} />
        <p className="mt-10 text-[clamp(1.2rem,1.7cqi,1.6rem)] [overflow-wrap:anywhere] empty:hidden">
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
        <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-lg">
          {content.basics.links.map((link, index) => (
            <li key={link.id} className="group relative">
              <EditableLink
                ui={ui}
                path={`basics.links.${index}`}
                link={link}
                className={`${LINK} ${FOCUS}`}
              />
              <ui.ItemActions list="basics.links" index={index} label="link" />
            </li>
          ))}
          <li>
            <ui.AddItem list="basics.links" label="Add link" />
          </li>
        </ul>
      </div>
    </section>
  );
}
