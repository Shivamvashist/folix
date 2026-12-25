import type { PortfolioContent, Project } from '@folix/schema';

import { EditableLink, getMailto, ProjectLink, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { DISPLAY, FAINT, GLOW, HUD, LINE, MUTED, toCode } from './style';

type PanelProps = { content: PortfolioContent; ui: TemplateUi };

/** Points as a list of `▸` lines. */
function Points({ ui, path, items }: { ui: TemplateUi; path: string; items: Project['highlights'] }) {
  const points = visiblePoints(ui, items);
  return (
    <>
      {points.length > 0 ? (
        <ul className="space-y-2">
          {points.map(({ item, index }) => (
            <li key={index} className="group/point relative flex gap-3 leading-relaxed">
              <span aria-hidden="true" className={`pt-0.5 text-xs ${GLOW}`}>
                ▸
              </span>
              <ui.Text
                path={`${path}.highlights.${index}`}
                value={item.text}
                label="Point"
                placeholder="What you did, or what changed"
                isMultiline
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

function Stack({ ui, path, label, items }: { ui: TemplateUi; path: string; label: string; items: string[] }) {
  if (!ui.isEditing && items.length === 0) return null;
  return (
    <p className="mb-5 flex flex-wrap items-center gap-2">
      <ui.Text
        path={`${path}.stackLabel`}
        value={label}
        label="Name of the stack line"
        placeholder="Loadout"
        className={`${HUD} ${FAINT}`}
      />
      {ui.isEditing ? (
        <ui.Text
          path={`${path}.stack`}
          value={items.join(', ')}
          label="Tools, separated by commas"
          placeholder="Tools, separated by commas"
          className="font-mono text-xs"
        />
      ) : (
        items.map((tool) => (
          <span key={tool} className={`border px-2 py-0.5 font-mono text-[0.7rem] ${LINE} ${MUTED}`}>
            {tool}
          </span>
        ))
      )}
    </p>
  );
}

/** The debrief of one mission: what opens over the page, or sits inline in the editor. */
export function MissionDetail({ ui, project, index }: { ui: TemplateUi; project: Project; index: number }) {
  const path = `projects.${index}`;
  return (
    <div>
      {ui.isEditing ? null : (
        <>
          <p className={`${HUD} ${FAINT}`}>
            {[project.role, project.year].filter((part) => part.trim() !== '').join(' / ')}
          </p>
          <h3
            className={`${DISPLAY} mt-2 mb-6 text-[clamp(1.75rem,5cqi,2.6rem)] leading-tight font-semibold`}
          >
            {project.title.text}
          </h3>
        </>
      )}
      <Stack ui={ui} path={path} label={project.stackLabel} items={project.stack} />
      <div className={MUTED}>
        <Points ui={ui} path={path} items={project.highlights} />
      </div>
      {visibleSubsections(ui, project.subsections).map(({ item, index: subIndex }) => (
        <div key={item.id} className={`group/sub relative mt-6 border-l pl-4 ${LINE}`}>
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
            className={`${HUD} ${GLOW}`}
          />
          <ui.Text
            as="p"
            path={`${path}.subsections.${subIndex}.body`}
            value={item.body.text}
            label="Subsection text"
            placeholder="Write this part of the story"
            isMultiline
            className={`mt-2 leading-relaxed ${MUTED}`}
          />
        </div>
      ))}
      <ui.AddItem list={`${path}.subsections`} label="Add subsection" className="mt-4" />
      <ProjectLink
        ui={ui}
        path={`${path}.url`}
        url={project.url}
        label="Open uplink ↗"
        className={`mt-6 inline-block border border-(--t-accent) px-3 py-1.5 ${HUD} ${GLOW} hover:bg-(--t-accent)/15`}
      />
    </div>
  );
}

export function ServiceRecord({ content, ui }: PanelProps) {
  return (
    <>
      <ol className={`relative space-y-6 border-l pl-6 ${LINE}`}>
        {content.experience.map((job, index) => {
          const path = `experience.${index}`;
          return (
            <li key={job.id} className="group relative">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[1.69rem] size-2 rotate-45 border border-(--t-accent) bg-[oklch(0.135_0.022_265)]"
              />
              <ui.ItemActions list="experience" index={index} label="role" />
              <p className={`${HUD} ${FAINT}`}>
                {toCode('R', index)}
                <span aria-hidden="true"> / </span>
                <ui.Text
                  path={`${path}.period`}
                  value={job.period}
                  label="Period"
                  placeholder="2022 to now"
                />
              </p>
              <h3 className={`${DISPLAY} mt-1 text-lg leading-snug font-medium`}>
                <ui.Text path={`${path}.role`} value={job.role} label="Role" placeholder="Your role" />
                <span className={FAINT}> @ </span>
                <ui.Text path={`${path}.company`} value={job.company} label="Company" placeholder="Company" />
              </h3>
              <div className={`mt-2 text-sm ${MUTED}`}>
                <Points ui={ui} path={path} items={job.highlights} />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-4" />
    </>
  );
}

export function Training({ content, ui }: PanelProps) {
  return (
    <>
      <ol className="space-y-4">
        {content.education.map((item, index) => (
          <li key={item.id} className="group relative">
            <ui.ItemActions list="education" index={index} label="entry" />
            <ui.Text
              as="p"
              path={`education.${index}.period`}
              value={item.period}
              label="Period"
              placeholder="2016 to 2020"
              className={`${HUD} ${FAINT}`}
            />
            <ui.Text
              as="h3"
              path={`education.${index}.qualification`}
              value={item.qualification}
              label="Qualification"
              placeholder="Qualification"
              className={`${DISPLAY} mt-1 text-lg font-medium`}
            />
            <ui.Text
              as="p"
              path={`education.${index}.school`}
              value={item.school}
              label="School"
              placeholder="School"
              className={`text-sm ${MUTED}`}
            />
          </li>
        ))}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-4" />
    </>
  );
}

export function Comms({ content, ui }: PanelProps) {
  const mailto = getMailto(content);
  return (
    <div className="grid gap-8 @3xl:grid-cols-[1.4fr_1fr] @3xl:items-end">
      <div>
        <ui.Text
          as="p"
          path="contact.invitation"
          value={content.contact.invitation}
          label="Invitation to get in touch"
          placeholder="Why should someone get in touch?"
          isMultiline
          className={`${DISPLAY} text-[clamp(1.5rem,4cqi,2.4rem)] leading-tight font-medium text-balance`}
        />
        {ui.isEditing ? (
          <p className="mt-6 font-mono">
            <ui.Text
              path="basics.email"
              value={content.basics.email}
              label="Email"
              placeholder="you@example.com"
            />
          </p>
        ) : mailto ? (
          <>
            <a
              href={mailto}
              className="group/send mt-8 inline-flex items-center gap-3 bg-(--t-accent) px-5 py-3 font-mono text-xs font-semibold tracking-[0.22em] text-(--t-on-accent) uppercase shadow-[0_0_30px_-6px_var(--t-accent)] transition-shadow hover:shadow-[0_0_44px_-4px_var(--t-accent)]"
            >
              Transmit
              <span aria-hidden="true" className="transition-transform group-hover/send:translate-x-1">
                ▸
              </span>
            </a>
            <p className={`mt-4 font-mono text-sm break-all ${MUTED}`}>{content.basics.email}</p>
          </>
        ) : null}
      </div>
      <ul className="space-y-2">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className={`group relative flex items-baseline gap-3 border-b pb-2 ${LINE}`}>
            <span aria-hidden="true" className={`${HUD} ${FAINT}`}>
              {toCode('CH', index)}
            </span>
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className="text-sm hover:text-(--t-accent-text)"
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
