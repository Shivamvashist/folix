import { describe, expect, it } from 'vitest';

import { AUTO_PUBLISH_QUIET_MS, getAutoPublishDelay } from './auto-publish';

describe('getAutoPublishDelay', () => {
  it('waits longer while a text is still open, and after a dropped connection', () => {
    expect(getAutoPublishDelay({ isTyping: false, hasFailed: false })).toBe(AUTO_PUBLISH_QUIET_MS);
    expect(getAutoPublishDelay({ isTyping: true, hasFailed: false })).toBeGreaterThan(AUTO_PUBLISH_QUIET_MS);
    expect(getAutoPublishDelay({ isTyping: false, hasFailed: true })).toBeGreaterThan(AUTO_PUBLISH_QUIET_MS);
  });
});
