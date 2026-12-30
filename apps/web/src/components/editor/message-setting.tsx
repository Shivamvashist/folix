'use client';

import Link from 'next/link';

import { SettingSwitch } from '@/components/editor/setting-switch';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { ROUTES } from '@/config/routes';
import { setAcceptsMessagesAction } from '@/server/engagement/set-accepts-messages.action';

type MessageSettingProps = {
  portfolioId: string;
  accepts: boolean;
  onChange: (accepts: boolean) => void;
};

/**
 * Whether the Contact section has a box where visitors write to the owner. Takes effect on the live page
 * straight away, with no need to publish again.
 */
export function MessageSetting({ portfolioId, accepts, onChange }: MessageSettingProps) {
  return (
    <SidebarGroup title="Messages">
      <SettingSwitch
        label="Visitors can message me"
        hint={
          accepts ? (
            <>
              Your Contact section has a box to write in. What visitors write arrives in your{' '}
              <Link
                href={ROUTES.messages}
                className="font-medium text-foreground underline underline-offset-4"
              >
                messages
              </Link>
              .
            </>
          ) : (
            'Visitors cannot write to you from your page. Your email shows only if you chose to show it.'
          )
        }
        isOn={accepts}
        onChange={onChange}
        save={(acceptsMessages) => setAcceptsMessagesAction({ portfolioId, acceptsMessages })}
      />
    </SidebarGroup>
  );
}
