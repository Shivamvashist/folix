import type { TemplateId } from '@folix/schema';

import { getTasteLook } from '@/components/tastes/looks';
import { TASTES } from '@/content/tastes';

/** How the tiles stand, by how many there are. An odd one lies on its side where it would leave a hole. */
const GRIDS: Record<number, string> = {
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  4: 'grid-cols-2 lg:grid-cols-4',
  3: 'grid-cols-2 lg:max-w-5xl lg:grid-cols-3',
  2: 'max-w-3xl grid-cols-2',
};

/** The tastes that can be picked: one whose template is switched off is not offered. */
export function getTasteTiles(isOff: (templateId: TemplateId) => boolean) {
  const tastes = TASTES.map((taste) => ({ taste, look: getTasteLook(taste.id) })).filter(
    ({ look }) => !isOff(look.templateId),
  );
  return {
    gridClassName: GRIDS[tastes.length] ?? 'max-w-sm grid-cols-1',
    tiles: tastes.map((tile, index) => ({
      ...tile,
      isWide: tastes.length > 1 && tastes.length % 2 === 1 && index === tastes.length - 1,
    })),
  };
}
