import type { SectionId } from '@folix/schema';

import { getThemeStyle } from '../theme-style';
import { EditableLink, getFirstName, getVisibleSections, isBetween } from '../parts';
import type { TemplateProps } from '../types';
import { SCROLL_TOP } from '../page';
import { CONSOLE_COMMANDS, CONSOLE_SECTIONS } from './sections';
import { fitLongestWord } from '../fit-name';
import { type CSSProperties, type ReactNode } from 'react';

/**
 * Console: a dark template that reads like a well-kept terminal session. The page is one
 * window. Each section is the output of a command, so the structure doubles as navigation:
 * `whoami`, `ls projects/`, `git log`, `skills --help`.
 *
 * Colours are fixed to this template, except the accent, which the owner picks.
 */

const SCREEN = 'bg-[oklch(0.13_0.008_250)] text-[oklch(0.9_0.01_250)]';
const WINDOW = 'border-[oklch(1_0_0)]/10 bg-[oklch(0.165_0.01_250)]';
const DIM = 'text-[oklch(0.62_0.015_250)]';
const RULE = 'border-[oklch(1_0_0)]/10';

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
        <div className={`mx-auto max-w-4xl overflow-hidden rounded-2xl border shadow-2xl ${WINDOW}`}>
          {/* Window chrome */}
          <header className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 ${RULE}`}>
            <div aria-hidden="true" className="flex gap-1.5">
              <span className="size-3 rounded-full bg-[oklch(0.68_0.19_25)]" />
              <span className="size-3 rounded-full bg-[oklch(0.84_0.16_85)]" />
              <span className="size-3 rounded-full bg-[oklch(0.75_0.18_145)]" />
            </div>
            <p className={`min-w-0 flex-1 truncate text-center text-xs ${DIM}`}>{handle}@folix: ~</p>
            {ui.isEditing || basics.availability.trim() ? (
              <p className="max-@2xl:w-full max-@2xl:justify-center flex items-center gap-2 text-xs">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-(--t-accent)" />
                <ui.Text
                  path="basics.availability"
                  value={basics.availability}
                  label="Availability"
                  placeholder="Open to new work"
                  className={DIM}
                />
              </p>
            ) : null}
          </header>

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
                      <a
                        href={`#${sectionId}`}
                        className={`inline-block rounded-md border px-2.5 py-1 text-xs transition-colors hover:border-(--t-accent) hover:text-(--t-accent-text) ${RULE} ${DIM}`}
                      >
                        ./{sectionId}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </section>

            {sections.map((sectionId) => (
              <ConsoleSection key={sectionId} id={sectionId}>
                {CONSOLE_SECTIONS[sectionId]({ content, theme, ui })}
              </ConsoleSection>
            ))}

            {/* The last prompt, with a blinking cursor */}
            <footer className={`border-t pt-8 ${RULE}`}>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {basics.links.map((link, index) => (
                  <li key={link.id} className="group relative">
                    <EditableLink
                      ui={ui}
                      path={`basics.links.${index}`}
                      link={link}
                      className="text-(--t-accent-text) underline-offset-4 hover:underline"
                      suffix={<span aria-hidden="true"> ↗</span>}
                    />
                    <ui.ItemActions list="basics.links" index={index} label="link" />
                  </li>
                ))}
                <li>
                  <ui.AddItem list="basics.links" label="Add link" />
                </li>
              </ul>
              <p className={`mt-8 flex items-center gap-2 ${DIM}`}>
                <span className="text-(--t-accent-text)">$</span>
                <span aria-hidden="true" className="inline-block h-4 w-2 animate-caret bg-(--t-accent)" />
              </p>
            </footer>
          </div>
        </div>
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
  children: ReactNode;
};

/** A section is a command and its output. The command line is the section's heading. */
function ConsoleSection({ id, children }: ConsoleSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={SCROLL_TOP}>
      <h2 id={`${id}-title`} className={`font-normal ${DIM}`}>
        <span className="text-(--t-accent-text)">$</span> {CONSOLE_COMMANDS[id]}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
