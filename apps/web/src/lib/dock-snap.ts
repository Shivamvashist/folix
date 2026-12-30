/** How far up the settings drawer of a phone stands: only its tabs, about half the screen, or all of it. */
export const DOCK_SNAPS = ['closed', 'half', 'full'] as const;
export type DockSnap = (typeof DOCK_SNAPS)[number];

/** A flick counts for as far as it would still travel in this time. */
const GLIDE_MS = 180;

type Release = {
  /** How much of the drawer shows as it is let go, in pixels. */
  shown: number;
  /** Pixels per millisecond, up is positive. */
  speed: number;
  /** How much shows at each stop. */
  stops: Record<DockSnap, number>;
};

/** The stop the drawer goes to when it is let go. */
export function pickDockSnap({ shown, speed, stops }: Release): DockSnap {
  const target = shown + speed * GLIDE_MS;
  return DOCK_SNAPS.reduce((best, snap) =>
    Math.abs(stops[snap] - target) < Math.abs(stops[best] - target) ? snap : best,
  );
}
