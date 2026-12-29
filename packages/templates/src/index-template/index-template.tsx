import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { getThemeStyle } from '../theme-style';
import { EditableLink, getVisibleSections, toAnchorId } from '../parts';
import type { TemplateProps, TemplateUi } from '../types';
import { type IndexItem, IndexShell } from './index-shell';
import { ContactPanel, EducationPanel, IntroPanel, ProjectPanel, RolePanel, SkillsPanel } from './panels';
import { LINE, MONO, MUTED, PAPER } from './style';

/**
 * Index: minimal and typographic. The whole portfolio is a numbered catalogue on the left; the
 * entry you pick opens on the right, its title resolving out of noise. No hero, no scroll of
 * sections: one list, one entry at a time, keyboard friendly (arrow keys move through it), and
 * every entry has its own link (`#work-<id>`).
 */
export function IndexTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  // The headline is the page's title. Without one, the name is.
  const hasHeadline = ui.isEditing || basics.headline.text.trim() !== '';
  return (
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'light')}
        className={`${PAPER} flex min-h-full flex-col font-sans wrap-break-word antialiased`}
      >
        <div className="mx-auto flex w-full max-w-[88rem] flex-1 flex-col px-5 @2xl:px-10">
          <header
            className={`flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b py-5 ${LINE}`}
          >
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1 wrap-anywhere">
              <ui.Text
                as={hasHeadline ? 'span' : 'h1'}
                path="basics.name"
                value={basics.name}
                label="Name"
                placeholder="Your name"
                className="font-index text-2xl"
              />
              <ui.Text
                path="basics.role"
                value={basics.role}
                label="Role"
                placeholder="Your role"
                className={`${MONO} ${MUTED}`}
              />
            </div>
            {ui.isEditing || basics.availability.trim() ? (
              <p className="flex items-center gap-2 text-sm">
                <span aria-hidden="true" className="relative flex size-2">
                  <span className="absolute inset-0 animate-ping rounded-full bg-(--t-accent) opacity-60 motion-reduce:hidden" />
                  <span className="relative size-2 rounded-full bg-(--t-accent)" />
                </span>
                <ui.Text
                  path="basics.availability"
                  value={basics.availability}
                  label="Availability"
                  placeholder="Open to new work"
                />
              </p>
            ) : null}
          </header>

          <div className="flex-1 py-10 @4xl:py-14">
            <IndexShell items={buildItems(content, ui)} isEditing={ui.isEditing} />
          </div>

          <footer className={`flex flex-wrap items-center justify-between gap-4 border-t py-6 ${LINE}`}>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {basics.links.map((link, index) => (
                <li key={link.id} className="group relative">
                  <EditableLink
                    ui={ui}
                    path={`basics.links.${index}`}
                    link={link}
                    className={`${MONO} hover:text-(--t-accent-text)`}
                    suffix=" ↗"
                  />
                  <ui.ItemActions list="basics.links" index={index} label="link" />
                </li>
              ))}
              <li>
                <ui.AddItem list="basics.links" label="Add link" />
              </li>
            </ul>
            <p aria-hidden="true" className={`hidden @4xl:block ${MONO} ${MUTED}`}>
              ↑ ↓ to browse
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}

function number(value: number): string {
  return String(value).padStart(2, '0');
}

/** The catalogue, in the owner's section order: headings, entries and (in the editor) add buttons. */
function buildItems(content: PortfolioContent, ui: TemplateUi): IndexItem[] {
  const items: IndexItem[] = [
    {
      kind: 'entry',
      id: 'intro',
      number: '00',
      title: 'Introduction',
      meta: content.basics.location,
      actions: null,
      panel: <IntroPanel content={content} ui={ui} />,
    },
  ];
  let count = 1;
  let hasAlsoHeading = false;

  function single(id: string, title: string, meta: string, panel: ReactNode) {
    if (!hasAlsoHeading) {
      const total = content.sections.filter(
        (section) => section.isVisible && ['skills', 'education', 'contact'].includes(section.id),
      ).length;
      items.push({ kind: 'heading', id: 'heading-also', label: 'Also', count: total });
      hasAlsoHeading = true;
    }
    items.push({ kind: 'entry', id, number: number(count++), title, meta, actions: null, panel });
  }

  for (const sectionId of getVisibleSections(content)) {
    if (sectionId === 'projects') {
      items.push({
        kind: 'heading',
        id: 'heading-work',
        label: 'Selected work',
        count: content.projects.length,
      });
      content.projects.forEach((project, index) => {
        items.push({
          kind: 'entry',
          id: toAnchorId('work', project.id),
          number: number(count++),
          title: project.title.text.trim() || 'Untitled project',
          meta: project.year,
          actions: <ui.ItemActions list="projects" index={index} label="project" />,
          panel: <ProjectPanel ui={ui} project={project} index={index} />,
        });
      });
      if (ui.isEditing)
        items.push({
          kind: 'add',
          id: 'add-project',
          node: <ui.AddItem list="projects" label="Add project" />,
        });
    } else if (sectionId === 'experience') {
      items.push({
        kind: 'heading',
        id: 'heading-roles',
        label: 'Experience',
        count: content.experience.length,
      });
      content.experience.forEach((job, index) => {
        const company = job.company.trim();
        items.push({
          kind: 'entry',
          id: toAnchorId('role', job.id),
          number: number(count++),
          title: [job.role.trim() || 'Role', company].filter(Boolean).join(', '),
          meta: job.period,
          actions: <ui.ItemActions list="experience" index={index} label="role" />,
          panel: <RolePanel ui={ui} job={job} index={index} />,
        });
      });
      if (ui.isEditing)
        items.push({ kind: 'add', id: 'add-role', node: <ui.AddItem list="experience" label="Add role" /> });
    } else if (sectionId === 'skills') {
      single('skills', 'Skills and tools', '', <SkillsPanel content={content} ui={ui} />);
    } else if (sectionId === 'education') {
      single('education', 'Education', '', <EducationPanel content={content} ui={ui} />);
    } else if (sectionId === 'contact') {
      single('contact', 'Contact', '', <ContactPanel content={content} ui={ui} />);
    }
  }
  return items;
}
