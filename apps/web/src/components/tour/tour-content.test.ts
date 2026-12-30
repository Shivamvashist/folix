import { portfolioContentSchema } from '@folix/schema';
import { expect, it } from 'vitest';

import { TOUR_CONTENT } from '@/content/tour';

it('shows an example on the tour that every template can render', () => {
  expect(portfolioContentSchema.safeParse(TOUR_CONTENT).error).toBeUndefined();
});
