'use client';

import type { AvatarId } from '@folix/schema';
import type { CSSProperties, ReactNode } from 'react';

import { Character } from './character';
import { getStageStyle, NIGHT, STAGE } from './style';
import { uncover } from './uncover';

type OpeningProps = {
  avatar: AvatarId;
  nav: ReactNode;
  /** Who this is, beside the character on a wide page and above the greeting on a narrow one. */
  intro: ReactNode;
  action: ReactNode;
  greeting: ReactNode;
  /** The paper that slides over the opening, with everything on it. */
  children: ReactNode;
  isStill: boolean;
  /** A long introduction: on a narrow page the character makes room for it. */
  isCrowded: boolean;
};

/**
 * The opening and the paper after it. The stage stays where it is while the paper rises over it.
 * The character stands in front of the letters and behind the paper: once the edge is up to its
 * eyes it holds on and rides along, looking over it. All of that is `position: sticky`, so it
 * moves with the page itself and needs no script.
 */
export function Opening({
  avatar,
  nav,
  intro,
  action,
  greeting,
  children,
  isStill,
  isCrowded,
}: OpeningProps) {
  return (
    <div
      style={{ ...getStageStyle(avatar), ...(isCrowded ? { '--fill': 0.36 } : null) } as CSSProperties}
      className={`relative ${STAGE}`}
    >
      <div
        id="top"
        data-stage=""
        className={isStill ? 'relative h-(--stage)' : 'relative h-[calc(var(--stage)*2-var(--lip))]'}
        onFocus={(event) => uncover(event, 'top')}
      >
        <section
          aria-label="Introduction"
          className={`flex h-(--stage) flex-col overflow-x-clip px-5 pb-[calc(var(--lip)+var(--tall)*0.94)] @4xl:px-[3cqi] ${NIGHT} ${isStill ? 'relative' : 'sticky top-(--pin)'}`}
        >
          {nav}
          <div className="mt-6 flex flex-col items-start gap-5 @4xl:absolute @4xl:inset-x-[3cqi] @4xl:bottom-[calc(var(--lip)+3.5rem)] @4xl:mt-0 @4xl:flex-row @4xl:items-end @4xl:justify-between">
            <div className="max-w-[34rem] @4xl:max-w-[min(25cqi,25rem)]">{intro}</div>
            {action}
          </div>
          <div className="mt-auto pt-7 @4xl:pt-0">{greeting}</div>
        </section>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(var(--stage)-var(--lip)+var(--tall)-var(--peek))] pt-[calc(var(--stage)-var(--lip)-var(--tall)*0.94)]">
          <div
            className={`mx-auto w-(--wide) translate-x-(--shift) ${isStill ? '' : 'sticky top-[calc(var(--pin)+var(--stage)-var(--lip)-var(--tall)*0.94)]'}`}
          >
            <div className="motion-safe:animate-pop-up">
              <Character avatar={avatar} isFirst isStill={isStill} className="pointer-events-auto w-full" />
            </div>
          </div>
        </div>
      </div>
      <div className={`relative z-10 ${isStill ? '-mt-(--lip)' : '-mt-(--stage)'}`}>{children}</div>
    </div>
  );
}

type EndingProps = {
  avatar: AvatarId;
  title: ReactNode;
  /** The invitation and the address. */
  invitation: ReactNode;
  letterbox: ReactNode;
  /** The paper plane, which needs the whole stage to fly around in. */
  plane?: ReactNode;
  isStill: boolean;
};

/**
 * The end of the page. On a wide window the paper lifts off it and the character is there again,
 * which works only when all of it fits in the window. Otherwise it simply follows the paper.
 */
export function Ending({ avatar, title, invitation, letterbox, plane, isStill }: EndingProps) {
  const isUnder =
    '@4xl:[@media(min-height:40rem)]:-mt-(--stage) @4xl:[@media(min-height:40rem)]:h-[calc(var(--stage)*2)]';
  const isPinned = '@4xl:[@media(min-height:40rem)]:sticky @4xl:[@media(min-height:40rem)]:top-(--pin)';
  return (
    <div
      style={getStageStyle(avatar)}
      className={`relative ${STAGE} ${isStill ? '' : isUnder}`}
      onFocus={(event) => uncover(event, 'contact')}
    >
      <span
        id="contact"
        className={`absolute top-0 ${isStill ? '' : '@4xl:[@media(min-height:40rem)]:top-(--stage)'} scroll-mt-[var(--page-top,0px)]`}
      />
      <section
        data-stage=""
        aria-labelledby="contact-title"
        className={`flex flex-col overflow-clip px-5 pt-20 @4xl:h-(--stage) @4xl:px-[3cqi] @4xl:pb-[calc(var(--tall)*0.92)] ${NIGHT} ${isStill ? 'relative' : `relative ${isPinned}`}`}
      >
        <div className="@4xl:mt-auto">{title}</div>
        <div className="mt-8 flex flex-col gap-10 @4xl:absolute @4xl:inset-x-[3cqi] @4xl:bottom-14 @4xl:mt-0 @4xl:flex-row @4xl:items-end @4xl:justify-between">
          <div className="@4xl:max-w-[min(26cqi,27rem)]">{invitation}</div>
          <div className="@4xl:w-[min(26cqi,27rem)]">{letterbox}</div>
        </div>
        <div className="pointer-events-none mt-6 h-[calc(var(--tall)*0.92)] @4xl:absolute @4xl:inset-x-0 @4xl:bottom-0 @4xl:mt-0">
          <Character
            avatar={avatar}
            isStill={isStill}
            className="pointer-events-auto mx-auto w-(--wide) translate-x-(--shift)"
          />
        </div>
        {plane}
      </section>
    </div>
  );
}
