/** The answer of the live address check (`GET /api/slugs/availability`). */
export type SlugAvailability = {
  slug: string;
  status: 'available' | 'yours' | 'taken' | 'held' | 'invalid';
  message: string;
};
