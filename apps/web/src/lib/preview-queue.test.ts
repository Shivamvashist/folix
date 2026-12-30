import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { distanceToMiddle, joinPreviewQueue } from './preview-queue';

/** As much of an element as the queue looks at. */
const at = (top: number) => ({ getBoundingClientRect: () => ({ top, height: 100 }) }) as unknown as Element;

describe('distanceToMiddle', () => {
  it('is nothing in the middle and grows both ways', () => {
    expect(distanceToMiddle({ top: 450, height: 100 }, 1000)).toBe(0);
    expect(distanceToMiddle({ top: 0, height: 100 }, 1000)).toBe(450);
    expect(distanceToMiddle({ top: 900, height: 100 }, 1000)).toBe(450);
  });
});

describe('joinPreviewQueue', () => {
  let scroll = () => {};

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', {
      innerHeight: 1000,
      addEventListener: (_: string, listener: () => void) => (scroll = listener),
      removeEventListener: () => {},
    });
  });
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('starts the one in the middle first, one at a time', () => {
    const started: string[] = [];
    joinPreviewQueue(at(2000), () => started.push('far'));
    joinPreviewQueue(at(450), () => started.push('middle'));
    vi.advanceTimersByTime(100);
    expect(started).toEqual(['middle']);
    vi.advanceTimersByTime(1000);
    expect(started).toEqual(['middle', 'far']);
  });

  it('waits until scrolling has come to rest', () => {
    const start = vi.fn();
    joinPreviewQueue(at(450), start);
    for (let moved = 0; moved < 10; moved++) {
      scroll();
      vi.advanceTimersByTime(60);
    }
    expect(start).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(start).toHaveBeenCalledOnce();
  });

  it('forgets one that has left', () => {
    const start = vi.fn();
    joinPreviewQueue(at(450), start)();
    vi.advanceTimersByTime(1000);
    expect(start).not.toHaveBeenCalled();
  });
});
