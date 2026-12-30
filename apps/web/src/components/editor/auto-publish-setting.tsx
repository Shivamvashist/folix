'use client';

import { SettingSwitch } from '@/components/editor/setting-switch';
import { AUTO_PUBLISH_QUIET_MS } from '@/lib/auto-publish';
import { setAutoPublishAction } from '@/server/portfolio/set-auto-publish.action';

type AutoPublishSettingProps = {
  portfolioId: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  isLive: boolean;
};

/** Whether edits go live by themselves, once their owner has stopped making them. */
export function AutoPublishSetting({ portfolioId, isOn, onChange, isLive }: AutoPublishSettingProps) {
  const hint = !isOn
    ? 'Off: your edits stay private until you publish them.'
    : isLive
      ? `Your page updates ${AUTO_PUBLISH_QUIET_MS / 1000} seconds after your last edit, and when you leave the editor.`
      : 'This starts once you have published your page yourself.';
  return (
    <SettingSwitch
      label="Publish updates automatically"
      hint={hint}
      isOn={isOn}
      onChange={onChange}
      save={(autoPublishes) => setAutoPublishAction({ portfolioId, autoPublishes })}
    />
  );
}
