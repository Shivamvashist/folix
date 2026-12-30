import type { SectionId } from '@folix/schema';

import { getThemeStyle } from '../theme-style';
import { EditableLink, getFirstName, getVisibleSections, isBetween } from '../parts';
import type { TemplateProps } from '../types';
import { SCROLL_TOP } from '../page';
import { ConsoleWindow } from './console-window';
import { CONSOLE_COMMANDS, CONSOLE_SECTIONS } from './sections';
import { SectionLink } from './section-link';
import { Shell } from './shell';
import { DIM, FOCUS, RULE, SCREEN } from './style';
import { Typed } from './typed';
import { fitLongestWord } from '../fit-name';
import { type CSSProperties, type ReactNode } from 'react';

/**
 * Console: a dark template that reads like a well-kept terminal session. The page is one
 * window. Each section is the output of a command, so the structure doubles as navigation:
 * `whoami`, `ls projects/`, `git log`, `skills --help`. The window folds and widens, a tool marks
 * itself wherever it was used, and the last prompt answers.
 */

export function ConsoleTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const sections = getVisibleSections(content);
  const handle = getFirstName(basics.name).toLowerCase() || 'you';

  return (
    // Container queries inside the template respond to this element, not the browser window.
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'dark')}
        className={`${SCREEN} min-h-full px-3 py-6 font-console text-[0.9rem] leading-relaxed wrap-break-word antialiased @2xl:px-6 @2xl:py-12`}
      >
        <ConsoleWindow
          host={`${handle}@folix`}
          sections={sections}
          isStill={ui.isEditing}
          availability={
            ui.isEditing || basics.availability.trim() ? (
              <p className="flex items-center gap-2 text-xs @max-2xl:w-full @max-2xl:justify-center">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-(--t-accent)" />
                <ui.Text
                  path="basics.availability"
                  value={basics.availability}
                  label="Availability"
                  placeholder="Open to new work"
                  className={DIM}
                />
              </p>
            ) : null
          }
        >
          <div className="space-y-12 px-5 py-8 @2xl:px-10 @2xl:py-12">
            {/* whoami: the opening */}
            <section
              aria-label="Introduction"
              style={{ '--fit': fitLongestWord(basics.name, 0.9, 80, 48) } as CSSProperties}
            >
              <Prompt command="whoami" />
              <ui.Text
                as="h1"
                path="basics.name"
                value={basics.name}
                label="Name"
                placeholder="Your name"
                className="mt-4 font-title text-[length:min(var(--fit),clamp(2.5rem,8cqi,5rem))] leading-none font-semibold tracking-[-0.04em] text-white"
              />
              <p className={`mt-4 flex flex-wrap gap-x-3 ${DIM}`}>
                <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
                {isBetween(ui, basics.role, basics.location) ? <span aria-hidden="true">·</span> : null}
                <ui.Text
                  path="basics.location"
                  value={basics.location}
                  label="Location"
                  placeholder="Your city"
                />
              </p>
              <p className="mt-6 max-w-2xl font-sans text-xl leading-snug text-(--t-accent-text) @2xl:text-2xl">
                <ui.Text
                  path="basics.headline"
                  value={basics.headline.text}
                  label="Headline"
                  placeholder="One sentence about what you do"
                />
              </p>

              <nav aria-label="Sections" className="mt-8">
                <ul className="flex flex-wrap gap-2">
                  {sections.map((sectionId) => (
                    <li key={sectionId}>
                      <SectionLink id={sectionId} />
                    </li>
                  ))}
                </ul>
              </nav>
            </section>

            {sections.map((sectionId) => (
              <ConsoleSection key={sectionId} id={sectionId} isStill={ui.isEditing}>
                {CONSOLE_SECTIONS[sectionId]({ content, theme, ui })}
              </ConsoleSection>
            ))}

            {/* The last prompt */}
            <footer className={`border-t pt-8 ${RULE}`}>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {basics.links.map((link, index) => (
                  <li key={link.id} className="group relative">
                    <EditableLink
                      ui={ui}
                      path={`basics.links.${index}`}
                      link={link}
                      className={`text-(--t-accent-text) underline-offset-4 hover:underline ${FOCUS}`}
                      suffix={<span aria-hidden="true"> ↗</span>}
                    />
                    <ui.ItemActions list="basics.links" index={index} label="link" />
                  </li>
                ))}
                <li>
                  <ui.AddItem list="basics.links" label="Add link" />
                </li>
              </ul>
              {ui.isEditing ? (
                <p className={`mt-8 flex items-center gap-2 ${DIM}`}>
                  <span className="text-(--t-accent-text)">$</span>
                  <span aria-hidden="true" className="inline-block h-4 w-2 animate-caret bg-(--t-accent)" />
                </p>
              ) : (
                <Shell content={content} />
              )}
            </footer>
          </div>
        </ConsoleWindow>
      </div>
    </div>
  );
}

function Prompt({ command }: { command: string }) {
  return (
    <p className={DIM}>
      <span className="text-(--t-accent-text)">$</span> {command}
    </p>
  );
}

type ConsoleSectionProps = {
  id: SectionId;
  isStill: boolean;
  children: ReactNode;
};

/** A section is a command and its output. The command line is the section's heading. */
function ConsoleSection({ id, isStill, children }: ConsoleSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={SCROLL_TOP}>
      <Typed id={id} command={CONSOLE_COMMANDS[id]} isStill={isStill}>
        {children}
      </Typed>
    </section>
  );
}
