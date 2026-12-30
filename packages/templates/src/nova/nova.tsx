import type { SectionId } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { ACCENTS } from '../accents';
import { fitName } from '../fit-name';
import { getVisibleSections } from '../parts';
import { getHeadingWidth, getThemeStyle } from '../theme-style';
import type { TemplateProps } from '../types';
import { SCROLL_TOP } from '../page';
import { NovaStar } from './nova-star';
import { Contact } from './contact';
import { Education, NovaSection, Roles, type SectionProps, Skills, Work } from './sections';
import { NightSky } from './sky';
import { buildSky } from './sky-data';
import { Stage } from './stage';
import { DAWN_INK, DAWN_MUTED, getDawn, INK, MUTED, NIGHT, TITLE } from './style';

const TITLES: Record<Exclude<SectionId, 'about'>, string> = {
  projects: 'Work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};

const PAGE = 'mx-auto w-full max-w-[96rem] px-6 @4xl:px-12';
/** The sky keeps the right side of a wide page to itself. */
const COLUMN = 'max-w-[46rem]';

/**
 * Nova: a career as a long exposure. Leave a camera open under the night sky and every star draws
 * a line as long as it was watched. Here every line is a role or a project from the owner's own
 * years, turning around one star that stands still. The page is one night, and ends at dawn.
 */
export function NovaTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const sections = getVisibleSections(content);
  const sky = buildSky(content);
  // The night ends with the way to get in touch, unless the owner put something after it.
  const hasDawn = sections.at(-1) === 'contact';
  const letter = getHeadingWidth(theme, 'jost');
  const narrow = fitName(basics.name || 'Your name', { width: 84, height: 40, smallest: 7.6, letter });
  const wide = fitName(basics.name || 'Your name', { width: 46, height: 22, smallest: 3.6, letter });
  const sizes = {
    ...getThemeStyle(theme, 'dark'),
    '--narrow': `${narrow.size}cqi`,
    '--wide': `${wide.size}cqi`,
  } as CSSProperties;

  return (
    <div style={sizes} className="@container min-h-full">
      <NightSky
        sky={sky}
        accent={ACCENTS[theme.accent].solid}
        isStill={ui.isEditing}
        className={`min-h-full ${NIGHT} ${INK}`}
      >
        <div className="font-sans wrap-break-word antialiased selection:bg-(--t-accent) selection:text-(--t-on-accent)">
          <Stage
            hasDial={!ui.isEditing && sky !== null}
            className="relative flex min-h-[calc(100svh-var(--page-top,0px))] flex-col justify-between"
          >
            {/* On a narrow page the year being read stands in the middle, so the words keep to the left of it. */}
            <div
              className={`${PAGE} flex flex-col gap-x-8 gap-y-1 pt-7 *:max-w-[42cqi] @4xl:flex-row @4xl:justify-between @4xl:pt-9 @4xl:*:max-w-none`}
            >
              <p data-words className="flex flex-wrap gap-x-5">
                <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
                <ui.Text
                  path="basics.location"
                  value={basics.location}
                  label="Location"
                  placeholder="Your city"
                  className={MUTED}
                />
              </p>
              <ui.Text
                as="p"
                path="basics.availability"
                value={basics.availability}
                label="Availability"
                placeholder="Open to new work"
                className={MUTED}
              />
            </div>
            <div className={`${PAGE} pt-[min(120cqi,58svh)] pb-9 @4xl:pt-40 @4xl:pb-12`}>
              <div data-words className="w-fit max-w-full @4xl:max-w-[54cqi]">
                <ui.Text
                  as="h1"
                  path="basics.name"
                  value={basics.name}
                  label="Name"
                  placeholder="Your name"
                  className={`-ml-[0.05em] text-[length:min(var(--narrow),7rem)] leading-[0.92] text-balance break-words @4xl:text-[length:min(var(--wide),13rem)] ${TITLE} tracking-[-0.045em]`}
                />
                <ui.Text
                  as="p"
                  path="basics.headline"
                  value={basics.headline.text}
                  label="Headline"
                  placeholder="One sentence about what you do"
                  className={`mt-5 max-w-[34ch] text-[clamp(1.3rem,2.2cqi,1.9rem)] leading-snug text-pretty @4xl:mt-7 ${TITLE}`}
                />
              </div>
            </div>
          </Stage>

          <div className={`${PAGE} pb-28 @3xl:pb-40`}>
            <div className={COLUMN}>
              {sections.includes('about') ? (
                <ui.Text
                  as="p"
                  path="basics.bio"
                  value={basics.bio.text}
                  label="About you"
                  placeholder="A short paragraph about you and how you work"
                  className={`pt-20 text-[clamp(1.35rem,2.5cqi,2rem)] leading-[1.38] text-pretty @3xl:pt-28 ${TITLE}`}
                />
              ) : null}
              {sections.map((id) =>
                id === 'about' || (id === 'contact' && hasDawn) ? null : (
                  <NovaSection key={id} id={id} title={TITLES[id]}>
                    {renderSection(id, { content, ui, sky })}
                  </NovaSection>
                ),
              )}
            </div>
          </div>

          {hasDawn ? (
            <section
              id="contact"
              aria-label="Contact"
              style={{ ...getThemeStyle(theme, 'light'), backgroundImage: getDawn() }}
              className={`relative pt-[30rem] pb-14 [--dawn:46rem] @3xl:pt-[42rem] @3xl:[--dawn:65rem] ${DAWN_INK} ${SCROLL_TOP}`}
            >
              {ui.isEditing ? null : <NovaStar sky={sky} />}
              <div className={`relative ${PAGE}`}>
                <Contact content={content} ui={ui} muted={DAWN_MUTED} />
              </div>
            </section>
          ) : null}
        </div>
      </NightSky>
    </div>
  );
}

function renderSection(id: Exclude<SectionId, 'about'>, props: SectionProps): ReactNode {
  switch (id) {
    case 'projects':
      return <Work {...props} />;
    case 'experience':
      return <Roles {...props} />;
    case 'skills':
      return <Skills {...props} />;
    case 'education':
      return <Education {...props} />;
    case 'contact':
      return <Contact content={props.content} ui={props.ui} muted={MUTED} />;
  }
}
