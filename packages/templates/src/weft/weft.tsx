import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { ACCENTS } from '../accents';
import { fitName } from '../fit-name';
import { getVisibleSections, toAnchorId } from '../parts';
import { getHeadingWidth } from '../theme-style';
import type { TemplateProps, TemplateUi } from '../types';
import { Cloth } from './cloth';
import { buildDraft } from './draft-data';
import { DraftTable } from './draft-table';
import { CLOSING_CLOTH, toRecipe } from './patterns';
import { SampleBook } from './sample-book';
import { Seam } from './seam';
import { CareLabels, ContactLabel, ShadeCard, WeftSection } from './sections';
import { Selvedge } from './selvedge';
import { FLANNEL, getWeftStyle, INK, MUTED, SATIN, TITLE } from './style';
import { ProjectStory, Roles } from './work';
import { WovenName } from './woven-name';

const TITLES = {
  projects: 'Selected work',
  experience: 'Experience',
  skills: 'Skills',
  education: 'Education',
  contact: 'Get in touch',
} as const;

/** A headline longer than this is set smaller, so it does not fill the first screen. */
const LONG_HEADLINE = 110;
/** A drafting grid with more columns than this gets a row to itself, below the shade card. */
const MOST_BESIDE = 12;
/** The room the name has, in hundredths of the page's width. */
const NARROW_ROOM = { width: 88, height: 92, smallest: 5 };
const WIDE_ROOM = { width: 90, height: 30, smallest: 4.5 };

/**
 * Weft: a weaving mill's sample book. The name is woven into a bolt of cloth in the owner's
 * accent, every project has a cloth made from its own tools, and what surrounds them is what
 * lies around a workroom: a tape measure, a shade card, care labels, a button to sew on. The
 * cloth is real weave, thread over thread, and gives under a hand.
 */
export function WeftTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const accent = ACCENTS[theme.accent].solid;
  const letter = getHeadingWidth(theme, 'special-gothic');
  const isAboutVisible = content.sections.some((section) => section.id === 'about' && section.isVisible);
  const sections = getVisibleSections(content).filter((id) => id !== 'about');

  return (
    <div className="@container min-h-full">
      <div
        style={getWeftStyle(theme)}
        className={`min-h-full overflow-x-clip font-sans antialiased selection:bg-[color-mix(in_oklch,var(--t-accent)_55%,transparent)] ${FLANNEL} ${INK}`}
      >
        <header>
          <WovenName
            narrow={fitName(basics.name, { ...NARROW_ROOM, letter })}
            wide={fitName(basics.name, { ...WIDE_ROOM, letter })}
            accent={accent}
            {...(ui.isEditing
              ? {
                  field: (
                    <ui.Text path="basics.name" value={basics.name} label="Name" placeholder="Your name" />
                  ),
                }
              : {})}
          />
          <Selvedge
            words={[basics.name, basics.role, basics.location, basics.availability]}
            accent={accent}
            isStill={ui.isEditing}
          />
        </header>

        <Seam isStill={ui.isEditing}>
          <div className="mx-auto max-w-[88rem] px-[4cqi] pb-24 @3xl:pb-36">
            <Introduction content={content} ui={ui} isAboutVisible={isAboutVisible} />
            {sections
              .filter((id) => id !== 'contact')
              .map((sectionId) => (
                <WeftSection key={sectionId} id={sectionId} title={TITLES[sectionId]}>
                  {renderSection(sectionId, content, ui, accent)}
                </WeftSection>
              ))}
          </div>
        </Seam>
        {sections.includes('contact') ? <Closing content={content} ui={ui} accent={accent} /> : null}
      </div>
    </div>
  );
}

type PartProps = { content: PortfolioContent; ui: TemplateUi };

function Introduction({ content, ui, isAboutVisible }: PartProps & { isAboutVisible: boolean }) {
  const { basics } = content;
  const isLabelled = ui.isEditing || Boolean(basics.role || basics.location || basics.availability);
  return (
    <div className="grid gap-x-16 gap-y-12 pt-14 @3xl:grid-cols-[minmax(0,1fr)_17rem] @3xl:pt-20">
      <div>
        <ui.Text
          as="p"
          path="basics.headline"
          value={basics.headline.text}
          label="Headline"
          placeholder="One sentence about what you do"
          className={`max-w-[24em] font-medium text-balance ${basics.headline.text.length > LONG_HEADLINE ? 'text-[clamp(1.4rem,2.5cqi,2.1rem)] leading-[1.2] tracking-[-0.02em]' : 'text-[clamp(1.6rem,3.5cqi,3.1rem)] leading-[1.1] tracking-[-0.03em]'}`}
        />
        {isAboutVisible ? (
          <ui.Text
            as="p"
            path="basics.bio"
            value={basics.bio.text}
            label="About you"
            placeholder="A short paragraph about you and how you work"
            isMultiline
            className={`mt-7 max-w-2xl text-lg leading-relaxed text-pretty ${MUTED}`}
          />
        ) : null}
      </div>
      {isLabelled ? (
        <div className="group/label w-full max-w-[17rem] self-start [perspective:44rem]">
          <div
            className={`relative origin-left rounded-[2px] px-8 py-6 text-[0.95rem] leading-snug shadow-[0_1px_1px_oklch(0.25_0.03_265/0.2),0_10px_16px_-6px_oklch(0.25_0.03_265/0.18)] transition-transform duration-300 ease-out motion-reduce:transition-none ${ui.isEditing ? '' : 'group-hover/label:[transform:rotateY(-17deg)]'} ${SATIN}`}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-3 left-2.5 w-[2.5px] bg-[repeating-linear-gradient(180deg_in_srgb,var(--t-accent-text)_0_9px,transparent_9px_15px)]"
            />
            <ui.Text
              as="p"
              path="basics.role"
              value={basics.role}
              label="Role"
              placeholder="Your role"
              className={`text-lg leading-tight ${TITLE}`}
            />
            <ui.Text
              as="p"
              path="basics.location"
              value={basics.location}
              label="Location"
              placeholder="Your city"
              className={`mt-2.5 ${MUTED}`}
            />
            <ui.Text
              as="p"
              path="basics.availability"
              value={basics.availability}
              label="Availability"
              placeholder="Open to new work"
              className={MUTED}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function renderSection(
  sectionId: Exclude<keyof typeof TITLES, 'contact'>,
  content: PortfolioContent,
  ui: TemplateUi,
  accent: string,
): ReactNode {
  switch (sectionId) {
    case 'projects':
      return <Projects content={content} ui={ui} accent={accent} />;
    case 'experience':
      return <Roles content={content} ui={ui} />;
    case 'skills':
      return <Skills content={content} ui={ui} />;
    case 'education':
      return <CareLabels content={content} ui={ui} />;
  }
}

/** While editing there are no swatches to pick from: every project is open, one under the other. */
function Projects({ content, ui, accent }: PartProps & { accent: string }) {
  const samples = content.projects.map((project, index) => {
    const stack = project.stack.filter((tool) => tool.trim() !== '');
    const title = project.title.text.trim() || 'Untitled project';
    return { project, index, stack, title, recipe: toRecipe(index, stack, title) };
  });

  if (!ui.isEditing) {
    return (
      <SampleBook
        accent={accent}
        samples={samples.map(({ project, index, stack, title, recipe }) => ({
          anchorId: toAnchorId('work', project.id),
          title,
          year: project.year,
          recipe,
          stackLabel: project.stackLabel,
          stack,
          story: <ProjectStory ui={ui} project={project} index={index} />,
        }))}
      />
    );
  }
  return (
    <>
      <ol className="space-y-16">
        {samples.map(({ project, index, recipe }) => (
          <li
            key={project.id}
            className="group relative grid gap-x-10 gap-y-6 @3xl:grid-cols-[11rem_minmax(0,1fr)]"
          >
            <ui.ItemActions list="projects" index={index} label="project" />
            <Cloth
              recipe={recipe}
              accent={accent}
              pitch={4}
              pinked={10}
              isStill
              className="aspect-square w-44 drop-shadow-[0_1px_1px_oklch(0.25_0.03_265/0.3)]"
            />
            <div>
              <ui.Text
                as="h3"
                path={`projects.${index}.title`}
                value={project.title.text}
                label="Project title"
                placeholder="Project title"
                className={`text-[clamp(1.5rem,2.7cqi,2.4rem)] leading-[1.05] ${TITLE}`}
              />
              <ProjectStory ui={ui} project={project} index={index} />
            </div>
          </li>
        ))}
      </ol>
      <ui.AddItem list="projects" label="Add project" className="mt-10" />
    </>
  );
}

function Skills({ content, ui }: PartProps) {
  const visible = getVisibleSections(content);
  const draft = ui.isEditing
    ? null
    : buildDraft(content, {
        projects: visible.includes('projects'),
        experience: visible.includes('experience'),
      });
  const isBeside = draft !== null && draft.columns.length <= MOST_BESIDE;
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)] gap-x-20 gap-y-14 ${isBeside ? '@5xl:grid-cols-[minmax(0,1fr)_auto]' : ''}`}
    >
      <div>
        <ShadeCard content={content} ui={ui} />
      </div>
      {draft ? <DraftTable {...draft} /> : null}
    </div>
  );
}

/** The last length of cloth, with a satin label sewn on: the way to get in touch. */
function Closing({ content, ui, accent }: PartProps & { accent: string }) {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative isolate overflow-clip bg-(--t-accent)"
    >
      <Cloth
        recipe={CLOSING_CLOTH}
        accent={accent}
        pitch={5}
        seconds={1.2}
        drape={2}
        isPressable
        isStill={ui.isEditing}
        className="absolute inset-0 -z-10 size-full touch-pan-y"
      />
      <div className="pointer-events-none mx-auto max-w-[88rem] px-[4cqi] py-20 @3xl:py-32">
        <div
          className={`pointer-events-auto relative w-full max-w-4xl rounded-[3px] px-8 py-12 shadow-[0_1px_2px_oklch(0.25_0.03_265/0.35),0_30px_50px_-18px_oklch(0.25_0.03_265/0.5)] @3xl:px-16 @3xl:py-16 ${SATIN}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-[2px] border-2 border-dashed border-(--t-accent-text) opacity-70"
          />
          <h2 id="contact-title" className={`mb-6 text-[clamp(2rem,4.6cqi,4.25rem)] leading-none ${TITLE}`}>
            {TITLES.contact}
          </h2>
          <ContactLabel content={content} ui={ui} />
        </div>
      </div>
    </section>
  );
}
