'use client';

import { AVATAR_IDS, DEFAULT_AVATAR_ID } from '@folix/schema';
import { AVATAR_NAMES, getAvatarUrl } from '@folix/templates';

import { useEditorStore } from '@/components/editor/editor-context';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

/** The character that stands for the owner in Cameo. Shown only while Cameo is the template. */
export function AvatarPicker() {
  const theme = useEditorStore((state) => state.document.theme);
  const setTheme = useEditorStore((state) => state.setTheme);
  const selected = theme.avatar ?? DEFAULT_AVATAR_ID;

  return (
    <SidebarGroup title="Character">
      <p className="text-sm text-muted-foreground">Who says hello on your page?</p>
      <div
        role="radiogroup"
        onKeyDown={moveInRadioGroup}
        aria-label="Character"
        className="mt-4 grid grid-cols-5 gap-2"
      >
        {AVATAR_IDS.map((avatarId) => {
          const isSelected = avatarId === selected;
          return (
            <button
              key={avatarId}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              aria-label={AVATAR_NAMES[avatarId]}
              title={AVATAR_NAMES[avatarId]}
              onClick={() => setTheme({ ...theme, avatar: avatarId })}
              className={cn(
                'group aspect-square overflow-clip rounded-2xl bg-muted px-1.5 pt-1.5 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50',
                isSelected && 'bg-brand-soft ring-2 ring-foreground',
              )}
            >
              {/* Small files of their own already, so there is nothing for next/image to do. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getAvatarUrl(avatarId)}
                alt=""
                loading="lazy"
                className="size-full origin-bottom object-cover object-top transition-transform duration-200 ease-out group-hover:scale-108 motion-reduce:transition-none"
              />
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm font-medium" aria-live="polite">
        {AVATAR_NAMES[selected]}
      </p>
    </SidebarGroup>
  );
}
