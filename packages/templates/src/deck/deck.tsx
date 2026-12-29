import type { PortfolioContent } from '@folix/schema';
import type { ReactNode } from 'react';

import { getThemeStyle } from '../theme-style';
import { getVisibleSections, toAnchorId, toIndexLabel } from '../parts';
import type { TemplateProps, TemplateUi } from '../types';
import { DeckShell } from './deck-shell';
import { CardLayout, ContactFace, EducationFace, IntroFace, SkillsFace } from './faces';
import { FELT_NOISE, INK, MONO, MUTED, SERIF, TABLE } from './style';
import type { DeckCardData } from './types';
import { ProjectFace, RoleFace } from './work-faces';

/**
 * Deck: the portfolio as a stack of thick paper cards on a felt table. One card at a time: throw
 * the top one aside (drag, arrow keys or the buttons) and it slides back under the deck; the
 * card you hold leans towards the pointer and catches the light. "Spread the cards" deals every
 * card face up to pick from. The contact card is printed in the owner's accent.
 *
 * Works the same on a phone, where a sideways swipe throws the card. Every card is server
 * markup, so all of it is in the page for search engines.
 */
export function DeckTemplate({ content, theme, ui }: TemplateProps): ReactNode {
  const { basics } = content;
  const cards = buildCards(content, ui);
  return (
    <div className="@container min-h-full">
      <div
        style={getThemeStyle(theme, 'light')}
        className={`${TABLE} ${INK} relative flex min-h-full flex-col overflow-x-clip font-sans wrap-break-word antialiased`}
      >
        <div
          aria-hidden="true"
          style={{ backgroundImage: FELT_NOISE }}
          className="pointer-events-none absolute inset-0 opacity-[0.13] mix-blend-multiply"
        />
        <header className="relative mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 pt-6 @2xl:px-10">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-3 wrap-anywhere">
            <span className={`${SERIF} text-2xl`}>{basics.name || 'Portfolio'}</span>
            <span className={`${MONO} ${MUTED}`}>{basics.role}</span>
          </p>
          <p className={`${MONO} ${MUTED}`}>A deck of {String(cards.length).padStart(2, '0')} cards</p>
        </header>
        <DeckShell
          cards={cards}
          isEditing={ui.isEditing}
          extras={
            ui.isEditing ? (
              <div className="mx-auto mt-10 flex max-w-[42rem] flex-wrap justify-center gap-2">
                <ui.AddItem list="projects" label="Add project" />
                <ui.AddItem list="experience" label="Add role" />
              </div>
            ) : null
          }
        />
      </div>
    </div>
  );
}

/** Every card, in the owner's section order. The bio is on the first card. */
function buildCards(content: PortfolioContent, ui: TemplateUi): DeckCardData[] {
  const face = (kind: string, glyph: string, body: ReactNode, actions?: ReactNode) => ({
    kind,
    glyph,
    body,
    actions,
  });
  const pending: { id: string; title: string; tone: DeckCardData['tone']; spec: ReturnType<typeof face> }[] =
    [
      {
        id: 'intro',
        title: content.basics.name || 'Hello',
        tone: 'paper',
        spec: face('Hello', '✦', <IntroFace content={content} ui={ui} />),
      },
    ];

  for (const sectionId of getVisibleSections(content)) {
    if (sectionId === 'projects') {
      content.projects.forEach((project, index) => {
        pending.push({
          id: toAnchorId('work', project.id),
          title: project.title.text.trim() || 'Untitled project',
          tone: 'paper',
          spec: face(
            `Project ${toIndexLabel(index)}`,
            '◆',
            <ProjectFace ui={ui} project={project} index={index} />,
            <ui.ItemActions list="projects" index={index} label="project" className="top-4 right-4" />,
          ),
        });
      });
    } else if (sectionId === 'experience') {
      content.experience.forEach((job, index) => {
        pending.push({
          id: toAnchorId('role', job.id),
          title: [job.role.trim() || 'Role', job.company.trim()].filter(Boolean).join(', '),
          tone: 'paper',
          spec: face(
            `Role ${toIndexLabel(index)}`,
            '●',
            <RoleFace ui={ui} job={job} index={index} />,
            <ui.ItemActions list="experience" index={index} label="role" className="top-4 right-4" />,
          ),
        });
      });
    } else if (sectionId === 'skills') {
      pending.push({
        id: 'skills',
        title: 'Skills and tools',
        tone: 'paper',
        spec: face('Skills', '▲', <SkillsFace content={content} ui={ui} />),
      });
    } else if (sectionId === 'education') {
      pending.push({
        id: 'education',
        title: 'Education',
        tone: 'paper',
        spec: face('Education', '■', <EducationFace content={content} ui={ui} />),
      });
    } else if (sectionId === 'contact') {
      pending.push({
        id: 'contact',
        title: 'Get in touch',
        tone: 'accent',
        spec: face('Contact', '✉︎', <ContactFace content={content} ui={ui} />),
      });
    }
  }

  return pending.map((item, index) => {
    const number = toIndexLabel(index);
    return {
      id: item.id,
      number,
      kind: item.spec.kind,
      glyph: item.spec.glyph,
      title: item.title,
      tone: item.tone,
      face: (
        <CardLayout number={number} glyph={item.spec.glyph} kind={item.spec.kind} actions={item.spec.actions}>
          {item.spec.body}
        </CardLayout>
      ),
    };
  });
}
