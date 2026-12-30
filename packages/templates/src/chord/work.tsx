import type { PortfolioContent } from '@folix/schema';

import { fitLongestWord } from '../fit-name';
import { SCROLL_TOP } from '../page';
import { ProjectLink, toAnchorId, toItemKey, visiblePoints, visibleSubsections } from '../parts';
import type { TemplateUi } from '../types';
import { ChordBox, PlayButton, ToolButton } from './play';
import { Sheet } from './sheet';
import { FOCUS, LINK, LOUD, QUIET, TITLE } from './style';
import { findString, type StringOf } from './tuning';

export type PartProps = {
  content: PortfolioContent;
  ui: TemplateUi;
  strings: readonly StringOf[];
  /** How wide the heading font runs, to fit long words. */
  letter: number;
};
type Work = PortfolioContent['projects'][number] | PortfolioContent['experience'][number];

export function Points({ ui, path, item }: { ui: TemplateUi; path: string; item: Work }) {
  return (
    <>
      <ul className="space-y-3">
        {visiblePoints(ui, item.highlights).map(({ item: point, index }) => (
          <li
            key={index}
            className="group relative border-l-3 border-current/30 pl-4 leading-relaxed text-pretty transition-colors duration-200 hover:border-(--loud) motion-reduce:transition-none"
          >
            <ui.Text
              path={`${path}.highlights.${index}`}
              value={point.text}
              label="Point"
              placeholder="What you did and what came of it"
            />
            <ui.ItemActions list={`${path}.highlights`} index={index} label="point" />
          </li>
        ))}
      </ul>
      <ui.AddItem list={`${path}.highlights`} label="Add point" className="mt-3" />
    </>
  );
}

/** The tools of a project or role, each on the string it stands for. */
export function Tools({
  ui,
  path,
  item,
  strings,
}: {
  ui: TemplateUi;
  path: string;
  item: Work;
  strings: readonly StringOf[];
}) {
  if (ui.isEditing) {
    return (
      <p>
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
    <div>
      {item.stackLabel.trim() === '' ? null : <p className={`mb-2 text-sm ${QUIET}`}>{item.stackLabel}</p>}
      <ToolList items={tools} strings={strings} />
    </div>
  );
}

export function ToolList({ items, strings }: { items: readonly string[]; strings: readonly StringOf[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((tool, index) => (
        <li key={toItemKey(tool, index)}>
          <ToolButton index={findString(strings, tool)}>{tool}</ToolButton>
        </li>
      ))}
    </ul>
  );
}

export function Projects({ content, ui, strings, letter }: PartProps) {
  return (
    <>
      <ol className="space-y-24 @3xl:space-y-40">
        {content.projects.map((project, index) => {
          const path = `projects.${index}`;
          const title = project.title.text.trim() || 'Untitled project';
          const id = toAnchorId('work', project.id);
          return (
            <li key={project.id} id={id} className={`group relative ${SCROLL_TOP}`}>
              <Sheet ground={index % 2 === 0 ? 'black' : 'bare'} side={index % 2 === 0 ? 'left' : 'right'}>
                <ui.ItemActions list="projects" index={index} label="project" />
                <div className="grid grid-cols-1 gap-x-12 gap-y-9 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
                  <div>
                    <h3
                      style={{
                        fontSize: `min(${fitLongestWord(title, letter, 78, 44)}, clamp(3.25rem, 8.4cqi, 8rem))`,
                      }}
                      className={`text-balance ${LOUD}`}
                    >
                      <ui.Text
                        path={`${path}.title`}
                        value={project.title.text}
                        label="Project title"
                        placeholder="Project title"
                      />
                    </h3>
                    <p className={`mt-4 flex flex-wrap gap-x-4 text-[1.05rem] ${QUIET}`}>
                      <ui.Text
                        path={`${path}.role`}
                        value={project.role}
                        label="Your role"
                        placeholder="Your role"
                      />
                      <ui.Text path={`${path}.year`} value={project.year} label="Year" placeholder="Year" />
                    </p>
                  </div>
                  {ui.isEditing ? null : (
                    <div className="flex flex-wrap items-end gap-x-8 gap-y-6 @4xl:flex-col @4xl:items-start">
                      <ChordBox id={id} className="w-44 @4xl:w-full" />
                      <PlayButton id={id} title={title} label="Play" />
                    </div>
                  )}
                </div>
                <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-9 @4xl:grid-cols-2">
                  <div className="space-y-8">
                    <div>
                      <Points ui={ui} path={path} item={project} />
                    </div>
                    <Tools ui={ui} path={path} item={project} strings={strings} />
                    <p className="empty:hidden">
                      <ProjectLink
                        ui={ui}
                        path={`${path}.url`}
                        url={project.url}
                        label="Visit the project"
                        className={`text-lg font-semibold ${LINK} ${FOCUS}`}
                      />
                    </p>
                  </div>
                  <div className="space-y-7 empty:hidden">
                    {visibleSubsections(ui, project.subsections).map(({ item, index: at }) => (
                      <div key={item.id} className="group relative">
                        <ui.ItemActions list={`${path}.subsections`} index={at} label="section" />
                        <h4 className={`text-2xl ${TITLE}`}>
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
                    <ui.AddItem list={`${path}.subsections`} label="Add section" />
                  </div>
                </div>
              </Sheet>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="relative z-20 mx-5 mt-6 @3xl:mx-12" />
    </>
  );
}
