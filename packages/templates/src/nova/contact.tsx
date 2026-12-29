import type { PortfolioContent } from '@folix/schema';

import { MessageBox } from '../message/message-box';
import { PullSend } from '../message/pull-send';
import { EditableLink, getMailto } from '../parts';
import type { TemplateUi } from '../types';
import { FOCUS, MESSAGE_LOOK, TITLE, TRAIL_LINK } from './style';

/** The way to get in touch. `muted` depends on whether it is still night or already dawn. */
export function Contact({
  content,
  ui,
  muted,
}: {
  content: PortfolioContent;
  ui: TemplateUi;
  muted: string;
}) {
  const mailto = getMailto(content);
  return (
    <>
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className={`max-w-[20ch] text-[clamp(2rem,5cqi,4rem)] leading-[1.08] text-balance ${TITLE}`}
      />
      <div className="mt-10 text-[clamp(1.25rem,2.6cqi,1.9rem)]">
        {ui.isEditing ? (
          <ui.Text
            path="basics.email"
            value={content.basics.email}
            label="Email"
            placeholder="you@example.com"
          />
        ) : mailto ? (
          <a href={mailto} className={`break-all ${TRAIL_LINK} ${FOCUS}`}>
            {content.basics.email}
          </a>
        ) : null}
      </div>
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={PullSend}
        look={MESSAGE_LOOK}
        className="mt-14 max-w-xl"
      />
      <ul className={`mt-10 flex flex-wrap gap-x-8 gap-y-3 ${muted}`}>
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink
              ui={ui}
              path={`basics.links.${index}`}
              link={link}
              className={`${TRAIL_LINK} ${FOCUS}`}
            />
            <ui.ItemActions list="basics.links" index={index} label="link" />
          </li>
        ))}
        <li>
          <ui.AddItem list="basics.links" label="Add link" />
        </li>
      </ul>
    </>
  );
}
