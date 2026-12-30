import type { PortfolioContent } from '@folix/schema';

import { SCROLL_TOP } from '../page';
import { EditableLink, getMailto, isBetween, toAnchorId, visiblePoints } from '../parts';
import type { TemplateUi } from '../types';
import { EndStage } from './end-stage';
import { FireStage } from './fire-stage';
import { Seal } from './seal';
import { FOCUS, LINK, MUTED, SECTION_TITLE, SIDES, TITLE } from './style';
import { Tiles } from './tiles';
import { Tools } from './work';

type SectionProps = { content: PortfolioContent; ui: TemplateUi; title: string };

/** The one dark room of the studio. */
export function Roles({ content, ui, title }: SectionProps) {
  return (
    <section
      id="experience"
      aria-label={title}
      className={`mt-20 overflow-x-clip bg-(--night) py-24 text-(--ash) [--ink:var(--ash)] [--plaster:var(--night)] @4xl:mt-32 @4xl:py-36 ${SCROLL_TOP}`}
    >
      <div className={SIDES}>
        <FireStage>
          <h2 className={SECTION_TITLE}>{title}</h2>
          <ol className="mt-12 space-y-14 @4xl:mt-20 @4xl:space-y-24">
            {content.experience.map((role, index) => {
              const path = `experience.${index}`;
              return (
                <li key={role.id} id={toAnchorId('role', role.id)} className={`group relative ${SCROLL_TOP}`}>
                  <ui.ItemActions list="experience" index={index} label="role" />
                  <ui.Text
                    as="p"
                    path={`${path}.period`}
                    value={role.period}
                    label="Period"
                    placeholder="2022 to now"
                    className={`mb-2 text-[1.0625rem] ${MUTED}`}
                  />
                  <h3 className={`text-[clamp(1.6rem,2.7cqi,2.6rem)] text-balance ${TITLE}`}>
                    <ui.Text path={`${path}.role`} value={role.role} label="Role" placeholder="Role" />
                    {isBetween(ui, role.role, role.company) ? ', ' : null}
                    <ui.Text
                      path={`${path}.company`}
                      value={role.company}
                      label="Company"
                      placeholder="Company"
                    />
                  </h3>
                  <ul className="mt-5 max-w-[38em] space-y-3">
                    {visiblePoints(ui, role.highlights).map(({ item, index: at }) => (
                      <li key={at} className="group relative pl-6 leading-relaxed text-pretty">
                        <span
                          aria-hidden="true"
                          className="absolute top-[0.62em] left-0 size-2 rounded-full bg-[#ff8a3c] shadow-[0_0_10px_2px_rgb(255_110_30/0.55)] transition-transform duration-300 group-hover:scale-150 motion-reduce:transition-none"
                        />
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
                </li>
              );
            })}
          </ol>
          <ui.AddItem list="experience" label="Add role" className="mt-8" />
        </FireStage>
      </div>
    </section>
  );
}

export function Skills({ content, ui, title }: SectionProps) {
  return (
    <section id="skills" aria-label={title} className={`${SIDES} ${SCROLL_TOP} pt-24 @4xl:pt-36`}>
      <h2 className={SECTION_TITLE}>{title}</h2>
      <div className="mt-12 space-y-16 @4xl:mt-16 @4xl:space-y-20">
        {content.skills.map((group, index) => (
          <div
            key={group.id}
            className="group relative grid grid-cols-1 gap-x-10 gap-y-7 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
          >
            <div className="relative">
              <ui.ItemActions list="skills" index={index} label="skill group" />
              <ui.Text
                as="h3"
                path={`skills.${index}.group`}
                value={group.group}
                label="Skill group name"
                placeholder="Group name"
                className={`text-[clamp(1.4rem,2cqi,1.9rem)] text-balance ${TITLE}`}
              />
            </div>
            {ui.isEditing ? (
              <ui.Text
                as="p"
                path={`skills.${index}.items`}
                value={group.items.join(', ')}
                label="Skills, separated by commas"
                placeholder="Skills, separated by commas"
                className="text-lg leading-relaxed"
              />
            ) : (
              <Tiles items={group.items.filter((item) => item.trim() !== '')} group={index} />
            )}
          </div>
        ))}
      </div>
      <ui.AddItem list="skills" label="Add skill group" className="mt-8" />
    </section>
  );
}

export function Schools({ content, ui, title }: SectionProps) {
  return (
    <section id="education" aria-label={title} className={`${SIDES} ${SCROLL_TOP} pt-24 @4xl:pt-36`}>
      <h2 className={SECTION_TITLE}>{title}</h2>
      <ol className="mt-10 grid grid-cols-1 gap-x-16 gap-y-10 @4xl:mt-14 @4xl:grid-cols-2">
        {content.education.map((item, index) => {
          const path = `education.${index}`;
          return (
            <li key={item.id} className="group relative flex items-center gap-6 @3xl:gap-8">
              <Seal name={item.school.trim() || item.qualification} />
              <div className="min-w-0">
                <ui.ItemActions list="education" index={index} label="entry" />
                <h3 className={`text-[clamp(1.3rem,2cqi,1.9rem)] text-balance ${TITLE}`}>
                  <ui.Text
                    path={`${path}.qualification`}
                    value={item.qualification}
                    label="Qualification"
                    placeholder="Qualification"
                  />
                </h3>
                <p className={`mt-2 flex flex-wrap gap-x-4 ${MUTED}`}>
                  <ui.Text path={`${path}.school`} value={item.school} label="School" placeholder="School" />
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
    </section>
  );
}

export function Contact({ content, ui, title }: SectionProps) {
  const mailto = getMailto(content);
  return (
    <section
      id="contact"
      aria-label={title}
      className={`${SIDES} ${SCROLL_TOP} overflow-x-clip pt-24 pb-20 @4xl:pt-32 @4xl:pb-28`}
    >
      <EndStage
        ui={ui}
        name={content.basics.name}
        pieces={content.projects.map((project) => ({
          id: project.id,
          ringCount: visiblePoints(ui, project.highlights).length,
        }))}
        before={
          <>
            <h2 className={SECTION_TITLE}>{title}</h2>
            <ui.Text
              as="p"
              path="contact.invitation"
              value={content.contact.invitation}
              label="Invitation to get in touch"
              placeholder="Why should someone get in touch?"
              className="mt-6 max-w-[34em] text-[1.15rem] leading-relaxed text-pretty"
            />
          </>
        }
        after={
          <>
            <p
              className={`mt-10 text-[clamp(1.25rem,2.1cqi,1.9rem)] [overflow-wrap:anywhere] empty:hidden ${TITLE}`}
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
          </>
        }
      />
    </section>
  );
}
