import type { PortfolioContent } from '@folix/schema';

import { ProjectLink, toAnchorId, toItemKey, visiblePoints, visibleSubsections } from '../parts';
import { SCROLL_TOP } from '../page';
import type { TemplateUi } from '../types';
import { PieceProvider, PieceStage, RingPoint } from './piece-stage';
import { FOCUS, getTitleFit, LINK, MUTED, SECTION_TITLE, SIDES, TITLE } from './style';

type Work = PortfolioContent['projects'][number] | PortfolioContent['experience'][number];

/** Tools, each with a drop of glaze in front. */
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
  const tools = item.stack.filter((tool) => tool.trim() !== '');
  if (tools.length === 0) return null;
  return (
    <div className="mt-8">
      {item.stackLabel.trim() === '' ? null : <p className={`mb-2.5 text-sm ${MUTED}`}>{item.stackLabel}</p>}
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {tools.map((tool, index) => (
          <li key={toItemKey(tool, index)} className="group/drop flex items-baseline gap-2.5">
            <span
              aria-hidden="true"
              style={{ backgroundColor: `var(--glaze-${index % 5})` }}
              className="size-3 shrink-0 translate-y-px rotate-45 rounded-[0_50%_50%_50%] shadow-[inset_1px_1px_2px_rgb(255_255_255/0.6),inset_-1px_-1px_2px_rgb(0_0_0/0.22),0_0_0_1px_color-mix(in_oklab,currentColor_28%,transparent)] transition-transform duration-500 ease-[cubic-bezier(0.3,1.9,0.5,1)] group-hover/drop:translate-y-1 group-hover/drop:scale-y-125 motion-reduce:transition-none"
            />
            {tool}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Projects({
  content,
  ui,
  letter,
  title,
}: {
  content: PortfolioContent;
  ui: TemplateUi;
  /** How wide the heading font runs, to fit long words. */
  letter: number;
  title: string;
}) {
  const hasRings = content.projects.some((project) => visiblePoints(ui, project.highlights).length > 0);
  return (
    <section id="projects" aria-label={title} className={`${SIDES} ${SCROLL_TOP} pt-20 pb-10 @4xl:pt-32`}>
      <div className="flex flex-col gap-x-16 gap-y-5 @4xl:flex-row @4xl:items-end @4xl:justify-between">
        <h2 className={SECTION_TITLE}>{title}</h2>
        {hasRings ? (
          <p className={`max-w-[25em] text-[1.0625rem] leading-relaxed text-pretty @4xl:pb-2 ${MUTED}`}>
            Every project is a piece of its own, with one ring for each result. Point at a result to find its
            ring.
          </p>
        ) : null}
      </div>
      <div className="mt-10 space-y-20 @4xl:mt-16 @4xl:space-y-28">
        {content.projects.map((project, index) => (
          <Project key={project.id} ui={ui} project={project} index={index} letter={letter} />
        ))}
      </div>
      <ui.AddItem list="projects" label="Add project" className="mt-10" />
    </section>
  );
}

function Project({
  ui,
  project,
  index,
  letter,
}: {
  ui: TemplateUi;
  project: PortfolioContent['projects'][number];
  index: number;
  letter: number;
}) {
  const path = `projects.${index}`;
  const points = visiblePoints(ui, project.highlights);
  return (
    <article
      id={toAnchorId('work', project.id)}
      className={`group relative grid grid-cols-1 gap-y-4 @4xl:grid-cols-12 @4xl:gap-x-10 ${SCROLL_TOP}`}
    >
      <PieceProvider>
        <div
          className={`-mx-6 min-w-0 @3xl:mx-0 @4xl:sticky @4xl:top-[calc(var(--page-top,0px)+8svh)] @4xl:row-start-1 @4xl:self-start ${
            index % 2 === 0 ? '@4xl:col-span-6 @4xl:col-start-1' : '@4xl:col-span-6 @4xl:col-start-7'
          }`}
        >
          <PieceStage id={project.id} index={index} ringCount={points.length} />
        </div>
        <div
          className={`relative min-w-0 self-center @4xl:row-start-1 @4xl:py-12 ${
            index % 2 === 0 ? '@4xl:col-span-6 @4xl:col-start-7' : '@4xl:col-span-6 @4xl:col-start-1'
          }`}
        >
          <ui.ItemActions list="projects" index={index} label="project" />
          <h3
            style={getTitleFit(project.title.text, letter)}
            className={`text-[length:min(var(--under),2.6rem)] text-balance @4xl:text-[length:min(var(--beside),clamp(2.25rem,4.1cqi,4rem))] ${TITLE}`}
          >
            <ui.Text
              path={`${path}.title`}
              value={project.title.text}
              label="Project title"
              placeholder="Project title"
            />
          </h3>
          <p className={`mt-3 flex flex-wrap gap-x-4 text-[1.0625rem] ${MUTED}`}>
            <ui.Text path={`${path}.role`} value={project.role} label="Your role" placeholder="Your role" />
            <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
          </p>
          <ul className="mt-5 max-w-[37em]">
            {points.map(({ item, index: at }, ring) => (
              <RingPoint key={at} ring={ring}>
                <ui.Text
                  path={`${path}.highlights.${at}`}
                  value={item.text}
                  label="Point"
                  placeholder="What you did and what came of it"
                />
                <ui.ItemActions list={`${path}.highlights`} index={at} label="point" />
              </RingPoint>
            ))}
          </ul>
          <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-3" />
          {visibleSubsections(ui, project.subsections).map(({ item, index: at }) => (
            <div key={item.id} className="group relative mt-7 max-w-[37em]">
              <ui.ItemActions list={`${path}.subsections`} index={at} label="section" />
              <h4 className={`text-xl ${TITLE}`}>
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
      </PieceProvider>
    </article>
  );
}
