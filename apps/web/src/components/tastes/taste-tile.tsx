import { getThemeStyle, type TasteSceneProps } from '@folix/templates/tastes';
import { motion } from 'motion/react';
import type { ComponentType } from 'react';

import type { TasteLook } from '@/components/tastes/looks';
import { cn } from '@/lib/utils';

type TasteTileProps = {
  look: TasteLook;
  name: string;
  /** What this taste is, in a few words. */
  line: string;
  Scene: ComponentType<TasteSceneProps>;
  /** `passed` means another one was picked. */
  state: 'open' | 'picked' | 'passed';
  /** Lies on its side until there is room for all tiles in one row. */
  isWide?: boolean;
  /**
   * The tiles stay open after one is picked and the choice can be changed, as in a form. Without it a
   * pick is final.
   */
  isChoice?: boolean;
  onPick: () => void;
};

/** One taste as a button. The picture inside moves when it is pointed at and answers when picked. */
export function TasteTile({
  look,
  name,
  line,
  Scene,
  state,
  isWide = false,
  isChoice = false,
  onPick,
}: TasteTileProps) {
  const isOpen = state === 'open' || isChoice;
  return (
    <motion.button
      type="button"
      onClick={onPick}
      aria-disabled={!isOpen}
      aria-pressed={isChoice ? state === 'picked' : undefined}
      initial="rest"
      animate={state === 'picked' ? 'picked' : 'rest'}
      whileHover={state === 'open' ? 'hover' : undefined}
      whileFocus={state === 'open' ? 'hover' : undefined}
      className="group block w-full rounded-3xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span
        style={getThemeStyle(look.theme, 'light')}
        className={cn(
          '[container-type:size] relative isolate block overflow-hidden rounded-3xl ring-1 ring-foreground/15 transition-shadow duration-300 lg:aspect-[4/5]',
          isWide ? 'aspect-[2/1] sm:aspect-[8.25/5]' : 'aspect-[4/5]',
          state === 'picked' ? 'ring-3 ring-brand' : 'group-hover:ring-foreground/45',
        )}
      >
        <Scene word={name} />
      </span>
      <span className="sr-only">{name}.</span>
      <span className="mt-3 block text-sm text-muted-foreground transition-colors group-hover:text-foreground">
        {line}
      </span>
    </motion.button>
  );
}
