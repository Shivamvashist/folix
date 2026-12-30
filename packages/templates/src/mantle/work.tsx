import type { PortfolioContent } from '@folix/schema';

import { SCROLL_TOP } from '../page';
import { ProjectLink, toAnchorId, toItemKey, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { RayPoint } from './marks';
import { COLUMN, FOCUS, getTitleFit, LINK, MUTED, SECTION_TITLE, SIDES, TITLE, VIEW, WORDS } from './style';

type Project = PortfolioContent['projects'][number];
type Work = Project | PortfolioContent['experience'][number];

/** Tools as rivets in a row: there are as many on the rim of the seal. */
export function Tools({ ui, path, item }: { ui: TemplateUi; path: string; item: Work }) {
  if (ui.isEditing) {
    return (
      <p className="mt-6">
        <ui.Text
          path={`${path}.stackLabel`}
          value={item.stackLabel}
          label="Name of this line"
          placeholder="Stack"
        />
        {': '}
        <ui.Text
          path={`${path}.stack`}
          value={item.stack.join(', ')}
          label="Tools, separated by commas"
          placeholder="Tools, separated by commas"
        />
      </p>
    );
  }
  const tools = getTools(item);
  if (tools.length === 0) return null;
  return (
    <div className="mt-7">
      {item.stackLabel.trim() === '' ? null : <p className={`mb-2 text-sm ${MUTED}`}>{item.stackLabel}</p>}
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {tools.map((tool, index) => (
          <li key={toItemKey(tool, index)} className="group/rivet flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff,var(--gilt)_45%,#3a2a10)] transition-transform duration-500 ease-[cubic-bezier(0.3,2,0.5,1)] group-hover/rivet:scale-160 motion-reduce:transition-none"
            />
            {tool}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const getTools = (item: Work): string[] => item.stack.filter((tool) => tool.trim() !== '');

type ProjectsProps = {
  content: PortfolioContent;
  ui: TemplateUi;
  /** How wide the heading font runs, to fit long words. */
  letter: number;
  title: string;
};

export function Projects({ content, ui, letter, title }: ProjectsProps) {
  const hasRays = content.projects.some((project) => visiblePoints(ui, project.highlights).length > 0);
  return (
    <section id="projects" aria-label={title} className={`${SIDES} ${SCROLL_TOP} @4xl:pb-[24svh]`}>
      <div data-place="seal:0" data-side="left" className={`${VIEW} @4xl:pt-[40svh]`}>
        <div data-words="" className={`${WORDS} ${COLUMN.left}`}>
          <h2 className={SECTION_TITLE}>{title}</h2>
          {hasRays ? (
            <p className={`mt-6 max-w-[27em] text-[1.0625rem] leading-relaxed text-pretty ${MUTED}`}>
              Every project has a seal of its own, forged with one ray for each result. Point at a result to
              light its ray.
            </p>
          ) : null}
          <ui.AddItem list="projects" label="Add project" className="mt-6" />
        </div>
      </div>
      {content.projects.map((project, index) => (
        <Project key={project.id} ui={ui} project={project} index={index} letter={letter} />
      ))}
    </section>
  );
}

type ProjectProps = { ui: TemplateUi; project: Project; index: number; letter: number };

function Project({ ui, project, index, letter }: ProjectProps) {
  const path = `projects.${index}`;
  return (
    <article
      id={toAnchorId('work', project.id)}
      data-place={`seal:${index}`}
      data-side="left"
      className={`flex flex-col justify-center @4xl:min-h-svh @4xl:py-[12svh] ${index === 0 ? '@max-4xl:pt-14' : VIEW} ${SCROLL_TOP}`}
    >
      <div data-words="" className={`group ${WORDS} ${COLUMN.left}`}>
        <ui.ItemActions list="projects" index={index} label="project" />
        <h3
          style={getTitleFit(project.title.text, letter)}
          className={`text-[length:min(var(--under),3rem)] text-balance @4xl:text-[length:min(var(--beside),clamp(2.75rem,4.8cqi,4.75rem))] ${TITLE}`}
        >
          <ui.Text
            path={`${path}.title`}
            value={project.title.text}
            label="Project title"
            placeholder="Project title"
          />
        </h3>
        <p className={`mt-4 flex flex-wrap gap-x-4 text-[1.0625rem] ${MUTED}`}>
          <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
          <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
        </p>
        <ul className="mt-5">
          {visiblePoints(ui, project.highlights).map(({ item, index: at }, ray) => (
            <RayPoint key={at} seal={index} ray={ray}>
              <ui.Text
                path={`${path}.highlights.${at}`}
                value={item.text}
                label="Point"
                placeholder="What you did and what came of it"
              />
              <ui.ItemActions list={`${path}.highlights`} index={at} label="point" />
            </RayPoint>
          ))}
        </ul>
        <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-3" />
        {visibleSubsections(ui, project.subsections).map(({ item, index: at }) => (
          <div key={item.id} className="group relative mt-7">
            <ui.ItemActions list={`${path}.subsections`} index={at} label="section" />
            <h4 className={`text-[1.6rem] ${TITLE}`}>
              <ui.Text
                path={`${path}.subsections.${at}.heading`}
                value={item.heading}
                label="Section heading"
                placeholder="Section heading"
              />
            </h4>
            <ui.Text
              as="p"
              path={`${path}.subsections.${at}.body`}
              value={item.body.text}
              label="Section text"
              placeholder="A few sentences"
              className="mt-2 leading-relaxed text-pretty"
            />
          </div>
        ))}
        <ui.AddItem list={`${path}.subsections`} label="Add section" className="mt-4" />
        <Tools ui={ui} path={path} item={project} />
        <p className="mt-8 empty:hidden">
          <ProjectLink
            ui={ui}
            path={`${path}.url`}
            url={project.url}
            label="Visit the project"
            className={`text-lg font-medium ${LINK} ${FOCUS}`}
          />
        </p>
      </div>
    </article>
  );
}
