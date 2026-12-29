'use client';

import type { PortfolioContent } from '@folix/schema';

import { FoldSend } from '../message/fold-send';
import { MessageBox } from '../message/message-box';
import { EditableLink, getMailto } from '../parts';
import type { TemplateUi } from '../types';
import { useCast } from './cast';
import { FOCUS, MESSAGE_LOOK, MUTED, MUTED_ON_NIGHT, SCRIBBLED, TITLE } from './style';

type PartProps = { content: PortfolioContent; ui: TemplateUi };

/** Why to get in touch, and the address. */
export function Invitation({ content, ui, isOnPaper = false }: PartProps & { isOnPaper?: boolean }) {
  const mailto = getMailto(content);
  return (
    <div className="relative z-2">
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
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

/** The owner's links, under the message box. */
function Links({ content, ui }: PartProps) {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-3 text-[1.08rem]">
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

/** Where to write, and the owner's links. The character is glad about every message. */
export function Letterbox({ content, ui }: PartProps) {
  const { poke } = useCast();
  return (
    <div className="relative z-2 space-y-8">
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={FoldSend}
        look={MESSAGE_LOOK}
        className="max-w-md"
        onSent={() => poke(window.innerWidth / 2)}
      />
      <Links content={content} ui={ui} />
    </div>
  );
}
