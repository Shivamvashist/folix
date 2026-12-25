import type { AvatarId } from '@folix/schema';

/** What each character is called in the picker: what it looks like, never who it is for. */
export const AVATAR_NAMES: Record<AvatarId, string> = {
  bucket: 'Bucket hat',
  shades: 'Shades',
  quiff: 'Quiff',
  curls: 'Curls',
  bun: 'Top knot',
  beanie: 'Beanie',
  bob: 'Bob',
  turban: 'Turban',
  scarf: 'Headscarf',
  silver: 'Silver beard',
  robot: 'Robot',
  cat: 'Cat',
};

/**
 * The pictures live in apps/web/public/avatars. `blank` has no pupils and `map` holds how near
 * each spot is (red) and where the white of the eyes shows (green): together they make the head
 * that turns and looks (`head-view.ts`).
 */
export function getAvatarUrl(id: AvatarId, part?: 'blank' | 'map'): string {
  return `/avatars/${id}${part ? `-${part}` : ''}.webp`;
}
