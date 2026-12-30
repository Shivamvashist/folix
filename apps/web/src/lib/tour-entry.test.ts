import { expect, it, vi } from 'vitest';

import { enterTourWithCv, takeTourEntry } from './tour-entry';

it('lets the tour skip the drop once', () => {
  const onInside = vi.fn();
  takeTourEntry(onInside);
  expect(onInside).not.toHaveBeenCalled();
  enterTourWithCv();
  takeTourEntry(onInside);
  takeTourEntry(onInside);
  expect(onInside).toHaveBeenCalledTimes(1);
});
