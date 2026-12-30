import type { SectionId } from '@folix/schema';
import type { ReactNode } from 'react';

import { fitName } from '../fit-name';
import { getVisibleSections } from '../parts';
import { getHeadingWidth } from '../theme-style';
import type { TemplateProps } from '../types';
import { Instrument } from './instrument';
import { Name } from './name';
import { PlayButton } from './play';
import { Contact, Roles, Schools, Skills } from './sections';
import { PosterSection, Sheet } from './sheet';
import { FOCUS, getChordStyle, LINK, LOUD, QUIET } from './style';
import { getPlace, type StringOf, tune } from './tuning';
import { type PartProps, Projects } from './work';

const TITLES: Record<Exclude<SectionId, 'about'>, string> = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Get in touch',
};
const NAV: Record<Exclude<SectionId, 'about'>, string> = {
  projects: 'Work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};

/** The room for the name, in hundredths of the page's width. */
const WIDE_ROOM = { width: 96, height: 38, smallest: 3 };
const NARROW_ROOM = { width: 90, height: 84, smallest: 3 };

/**
 * Chord: a concert poster that can be played. Every tool is a string across the whole page, thick and
 * low when it was used a lot. A project is the chord of its tools, a role is struck once for each of its
 * years, and one button plays the career from the beginning. Hands make the strings ring too.
 */
export function ChordTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const tuning = tune(content);
  const letter = getHeadingWidth(theme, 'big-shoulders');
  const visible = getVisibleSections(content);
  const sections = visible.filter((id) => id !== 'about');
  const name = basics.name.trim();
  const fit = (room: typeof WIDE_ROOM) => fitName(name.toUpperCase(), { ...room, letter });
  const parts: PartProps = { content, ui, strings: tuning.strings, letter };

  return (
    <div className="@container min-h-full">
      <Instrument tuning={tuning} isStill={ui.isEditing} style={getChordStyle(theme)}>
        <header className="flex min-h-[max(calc(100svh-var(--page-top,0px)),42rem)] flex-col">
          <Labels strings={tuning.strings} />
          <div className="relative z-10 px-[2cqi] @max-3xl:px-5">
            {ui.isEditing ? (
              <h1 className={`text-[clamp(4rem,18cqi,16rem)] ${LOUD}`}>
                <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
              </h1>
            ) : name ? (
              <Name name={name} narrow={fit(NARROW_ROOM)} wide={fit(WIDE_ROOM)} />
            ) : null}
          </div>
          <div className="mt-auto pt-14 @3xl:pt-8">
            <Sheet ground="black" className="@3xl:mr-[32cqi]! @3xl:py-9!">
              <p className={`flex flex-wrap gap-x-4 text-[1.05rem] ${QUIET}`}>
                <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
                <ui.Text
                  path="basics.location"
                  value={basics.location}
                  label="Location"
                  placeholder="Your city"
                />
                <ui.Text
                  path="basics.availability"
                  value={basics.availability}
                  label="Availability"
                  placeholder="Open to new work"
                />
              </p>
              <ui.Text
                as="p"
                path="basics.headline"
                value={basics.headline.text}
                label="Headline"
                placeholder="One sentence about what you do"
                className="mt-4 text-[clamp(1.4rem,2.5cqi,2.2rem)] leading-tight font-semibold text-balance"
              />
              {visible.includes('about') ? (
                <ui.Text
                  as="p"
                  path="basics.bio"
                  value={basics.bio.text}
                  label="About you"
                  placeholder="A short paragraph about you and how you work"
                  className="mt-4 max-w-2xl leading-relaxed text-pretty"
                />
              ) : null}
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <PlayButton id={null} title="" label="Play my career" />
                {ui.isEditing ? null : (
                  <nav aria-label="Sections" className="flex flex-wrap gap-x-5">
                    {sections.map((id) => (
                      <a
                        key={id}
                        href={`#${id}`}
                        className={`inline-flex min-h-11 items-center font-semibold ${LINK} ${FOCUS}`}
                      >
                        {NAV[id]}
                      </a>
                    ))}
                  </nav>
                )}
              </div>
            </Sheet>
          </div>
        </header>

        {sections.map((id) => (
          <PosterSection key={id} id={id} title={TITLES[id]}>
            {renderSection(id, parts)}
          </PosterSection>
        ))}
        <div aria-hidden="true" className="h-24 @3xl:h-44" />
      </Instrument>
    </div>
  );
}

function renderSection(id: keyof typeof TITLES, parts: PartProps): ReactNode {
  switch (id) {
    case 'projects':
      return <Projects {...parts} />;
    case 'experience':
      return <Roles {...parts} />;
    case 'skills':
      return <Skills {...parts} />;
    case 'education':
      return <Schools {...parts} />;
    case 'contact':
      return <Contact {...parts} />;
  }
}

/** What each string is, written along it at the top. The same words stand in the lists further down. */
function Labels({ strings }: { strings: readonly StringOf[] }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-40 shrink-0 text-[0.8rem] font-semibold @3xl:h-40 @3xl:text-[0.95rem]"
    >
      {strings.map(({ label }, index) => (
        <span
          key={index}
          style={{ left: `${getPlace(index, strings.length) * 100}%` }}
          className="absolute top-20 bottom-3 ml-1 overflow-hidden whitespace-nowrap [writing-mode:vertical-rl] @3xl:ml-2"
        >
          {label}
        </span>
      ))}
    </div>
  );
}
