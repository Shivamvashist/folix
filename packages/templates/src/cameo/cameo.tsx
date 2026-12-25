import { DEFAULT_AVATAR_ID, type PortfolioContent, type SectionId } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { EditableLink, getMailto, getVisibleSections, toAnchorId } from '../parts';
import { getHeadingWidth } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { CastProvider } from './cast';
import { Glass } from './glass';
import { Greeting } from './greeting';
import { fitGreeting, fitPlainGreeting, type Greeting as Fitted, getLinesHeight } from './greeting-data';
import { Plane } from './plane';
import { Plant } from './plant';
import { CameoSection, Education, OpenCards, Roles, Skills } from './sections';
import { Snail } from './snail';
import { Stack } from './stack';
import { Ending, Opening } from './stage';
import { Story } from './story';
import {
  FOCUS,
  getCameoStyle,
  getPaperStyle,
  LOUD,
  MUTED,
  MUTED_ON_NIGHT,
  NIGHT,
  PAPER,
  SCRIBBLED,
  TITLE,
} from './style';
import { YoYo } from './yo-yo';

const TITLES: Record<Exclude<SectionId, 'about'>, string> = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Get in touch',
};
const NAV: Record<SectionId, string> = {
  about: 'About',
  projects: 'Work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};
/** What a phone has room for. */
const ALWAYS_IN_NAV: readonly SectionId[] = ['projects', 'experience', 'contact'];

/** The room for the greeting, in hundredths of the page's width. */
const WIDE_ROOM = { width: 93, height: 30 };
const NARROW_ROOM = { width: 88, height: 50 };
const LONG_HEADLINE = 120;

/**
 * Cameo: a character the owner picks says hello, and then keeps turning up. It looks over the
 * edge of the paper, hides behind the projects and is there again at the end. Between its
 * appearances are heavy type that gives under a hand and a few drawings to play with.
 */
export function CameoTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const avatar = theme.avatar ?? DEFAULT_AVATAR_ID;
  const visible = getVisibleSections(content).filter((id) => ui.isEditing || hasContent(content, id));
  const isEndingLast = visible.at(-1) === 'contact';
  const onPaper = visible.filter((id) => !(id === 'contact' && isEndingLast));

  const fit = (text: string, room: typeof WIDE_ROOM) =>
    theme.fonts?.heading && theme.fonts.heading !== 'anybody'
      ? fitPlainGreeting(text, room, getHeadingWidth(theme, 'anybody'))
      : fitGreeting(text, room);
  const name = basics.name.trim();
  const hello = name ? `Hi, I'm ${name}` : 'Hello';

  return (
    <CastProvider>
      <div className="@container min-h-full">
        <div
          style={getCameoStyle(theme)}
          className={`min-h-full overflow-x-clip font-sans antialiased selection:bg-(--t-accent) selection:text-(--t-on-accent) ${NIGHT}`}
        >
          <Opening
            avatar={avatar}
            isStill={ui.isEditing}
            isCrowded={basics.headline.text.length > LONG_HEADLINE}
            nav={<Nav sections={visible} />}
            intro={<Intro content={content} ui={ui} />}
            action={visible.includes('contact') ? <Hail /> : null}
            greeting={
              ui.isEditing ? (
                <h1 className={`text-center text-[clamp(2.5rem,11cqi,9rem)] leading-[0.82] ${LOUD}`}>
                  Hi, I&apos;m{' '}
                  <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
                </h1>
              ) : (
                <Loud as="h1" text={hello} narrow={fit(hello, NARROW_ROOM)} wide={fit(hello, WIDE_ROOM)} />
              )
            }
          >
            <div style={getPaperStyle(theme)} className={`rounded-[2rem] @4xl:rounded-[3.5rem] ${PAPER}`}>
              <div className="mx-auto max-w-[92rem] px-5 pt-20 pb-24 @4xl:px-[6cqi] @4xl:pt-32 @4xl:pb-40">
                {onPaper.map((sectionId, index) => (
                  <PaperSection
                    key={sectionId}
                    id={sectionId}
                    isFirst={index === 0}
                    content={content}
                    ui={ui}
                  >
                    {sectionId === 'projects' && !ui.isEditing ? (
                      <Stack
                        avatar={avatar}
                        cards={content.projects.map((project, at) => ({
                          anchorId: toAnchorId('work', project.id),
                          title: project.title.text.trim() || 'Untitled project',
                          year: project.year,
                          role: project.role,
                          story: <Story ui={ui} project={project} index={at} />,
                        }))}
                      />
                    ) : null}
                  </PaperSection>
                ))}
              </div>
            </div>
          </Opening>
          {isEndingLast ? (
            <Ending
              avatar={avatar}
              isStill={ui.isEditing}
              title={
                <Loud
                  as="h2"
                  id="contact-title"
                  text={TITLES.contact}
                  narrow={fit(TITLES.contact, NARROW_ROOM)}
                  wide={fit(TITLES.contact, { ...WIDE_ROOM, height: 20 })}
                />
              }
              invitation={<Invitation content={content} ui={ui} />}
              links={<Links content={content} ui={ui} />}
              plane={ui.isEditing ? null : <Plane />}
            />
          ) : null}
        </div>
      </div>
    </CastProvider>
  );
}

function hasContent(content: PortfolioContent, id: SectionId): boolean {
  switch (id) {
    case 'about':
      return content.basics.bio.text.trim() !== '';
    case 'contact':
      return true;
    default:
      return content[id].length > 0;
  }
}

type LoudProps = { as: 'h1' | 'h2'; id?: string; text: string; narrow: Fitted; wide: Fitted };

/** A line of capitals as wide as the page, broken one way for phones and another for the rest. */
function Loud({ as: Tag, id, text, narrow, wide }: LoudProps) {
  const toStyle = ({ size, lines }: Fitted) =>
    ({
      // Never higher than its share of the stage, however wide the page is.
      fontSize: `min(${size}cqi, calc(var(--stage) * ${((lines.length > 2 ? 0.19 : 0.27) / getLinesHeight(lines.length)).toFixed(3)}))`,
      // The character overlaps the letters, but never so far that a line cannot be read.
      marginBottom: 'calc(-1 * min(var(--tall) * 0.13, 0.36em))',
    }) as CSSProperties;
  const tight = `text-center [&_[data-row]]:last:-mb-[0.18em] [&_[data-row]]:leading-none ${LOUD}`;
  return (
    <Tag id={id} className="-mx-5 @4xl:-mx-[3cqi]">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" style={toStyle(narrow)} className="block @4xl:hidden">
        <Greeting greeting={narrow} className={`block ${tight}`} />
      </span>
      <span aria-hidden="true" style={toStyle(wide)} className="hidden @4xl:block">
        <Greeting greeting={wide} className={`block ${tight}`} />
      </span>
    </Tag>
  );
}

function Nav({ sections }: { sections: readonly SectionId[] }) {
  if (sections.length === 0) return null;
  return (
    <nav aria-label="Sections" className="relative z-2 pt-6 @4xl:pt-7">
      <ul className="flex justify-between gap-5 text-[1.02rem]">
        {sections.map((id) => (
          <li key={id} className={ALWAYS_IN_NAV.includes(id) ? '' : 'hidden @2xl:block'}>
            <a
              href={`#${id === 'projects' ? 'work' : id}`}
              className={`${SCRIBBLED} decoration-transparent ${FOCUS}`}
            >
              {NAV[id]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Hail() {
  return (
    <a
      href="#contact"
      className={`relative z-2 inline-flex h-13 shrink-0 items-center rounded-full bg-(--t-accent) px-7 text-[1.05rem] font-semibold text-(--t-on-accent) transition-[padding] duration-300 ease-out hover:px-9 motion-reduce:transition-none ${FOCUS} focus-visible:outline-(--t-accent)`}
    >
      Say hello
    </a>
  );
}

type PartProps = { content: PortfolioContent; ui: TemplateUi };

function Intro({ content, ui }: PartProps) {
  const { basics } = content;
  const isLong = basics.headline.text.length > LONG_HEADLINE;
  return (
    <div className="relative z-2">
      <ui.Text
        as="p"
        path="basics.headline"
        value={basics.headline.text}
        label="Headline"
        placeholder="One sentence about what you do"
        className={`text-pretty ${isLong ? 'text-base leading-snug' : 'text-[clamp(1.1rem,1.5cqi,1.35rem)] leading-snug'}`}
      />
      <p className={`mt-3 flex flex-wrap gap-x-4 leading-snug ${MUTED_ON_NIGHT}`}>
        <ui.Text path="basics.role" value={basics.role} label="Role" placeholder="Your role" />
        <ui.Text path="basics.location" value={basics.location} label="Location" placeholder="Your city" />
        <ui.Text
          path="basics.availability"
          value={basics.availability}
          label="Availability"
          placeholder="Open to new work"
        />
      </p>
    </div>
  );
}

type PaperSectionProps = PartProps & { id: SectionId; isFirst: boolean; children: ReactNode };

/** One section on the paper. `children` is the pile of projects, which needs more than content. */
function PaperSection({ id, isFirst, content, ui, children }: PaperSectionProps) {
  const isStill = ui.isEditing;
  switch (id) {
    case 'about':
      return (
        <section id="about" aria-label="About" className="scroll-mt-24">
          <div className="flex items-end justify-between gap-10">
            <ui.Text
              as="p"
              path="basics.bio"
              value={content.basics.bio.text}
              label="About you"
              placeholder="A short paragraph about you and how you work"
              isMultiline
              className={`max-w-[30em] text-pretty ${content.basics.bio.text.length > 420 ? 'text-[clamp(1.2rem,1.7cqi,1.5rem)] leading-normal' : 'text-[clamp(1.35rem,2.5cqi,2.2rem)] leading-[1.35]'}`}
            />
            <div className="hidden @2xl:block">
              <Glass isStill={isStill} />
            </div>
          </div>
          <Snail isStill={isStill} />
        </section>
      );
    case 'projects':
      return (
        <CameoSection id="work" title={TITLES.projects} isFirst={isFirst}>
          {/* Room for the head that looks over the first card. */}
          {isStill ? (
            <OpenCards content={content} ui={ui} />
          ) : (
            <div className="pt-16 @4xl:pt-14">{children}</div>
          )}
        </CameoSection>
      );
    case 'experience':
      return (
        <CameoSection
          id="experience"
          title={TITLES.experience}
          isFirst={isFirst}
          doodle={<Plant roles={content.experience.length} isStill={isStill} />}
        >
          <Roles content={content} ui={ui} />
        </CameoSection>
      );
    case 'skills':
      return (
        <CameoSection id="skills" title={TITLES.skills} isFirst={isFirst} doodle={<YoYo isStill={isStill} />}>
          <Skills content={content} ui={ui} />
        </CameoSection>
      );
    case 'education':
      return (
        <CameoSection id="education" title={TITLES.education} isFirst={isFirst}>
          <Education content={content} ui={ui} />
        </CameoSection>
      );
    case 'contact':
      return (
        <CameoSection id="contact" title={TITLES.contact} isFirst={isFirst}>
          <div className="space-y-8">
            <Invitation content={content} ui={ui} isOnPaper />
            <Links content={content} ui={ui} />
          </div>
        </CameoSection>
      );
  }
}

function Invitation({ content, ui, isOnPaper = false }: PartProps & { isOnPaper?: boolean }) {
  const mailto = getMailto(content);
  return (
    <div className="relative z-2">
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        isMultiline
        className={`max-w-[32em] text-[1.08rem] leading-relaxed text-pretty ${isOnPaper ? MUTED : MUTED_ON_NIGHT}`}
      />
      <p
        className={`mt-5 text-[clamp(1.25rem,1.9cqi,1.7rem)] leading-tight [overflow-wrap:anywhere] ${TITLE}`}
      >
        {ui.isEditing ? (
          <ui.Text
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
          />
        ) : mailto ? (
          <a href={mailto} className={`${SCRIBBLED} ${FOCUS}`}>
            {content.basics.email}
          </a>
        ) : null}
      </p>
    </div>
  );
}

function Links({ content, ui }: PartProps) {
  return (
    <ul className="relative z-2 flex flex-wrap gap-x-6 gap-y-3 text-[1.08rem] @4xl:justify-end">
      {content.basics.links.map((link, index) => (
        <li key={link.id} className="group relative">
          <EditableLink
            ui={ui}
            path={`basics.links.${index}`}
            link={link}
            className={`${SCRIBBLED} ${FOCUS}`}
          />
          <ui.ItemActions list="basics.links" index={index} label="link" />
        </li>
      ))}
      <li>
        <ui.AddItem list="basics.links" label="Add link" />
      </li>
    </ul>
  );
}
