/**
 * When a page that publishes by itself goes live. Every edit is saved within a second, but a page goes
 * live only when its owner has stopped for a moment, so visitors never see one half done.
 */

/** This long without an edit counts as done. */
export const AUTO_PUBLISH_QUIET_MS = 15_000;

/** The cursor is still in a text: they are probably thinking about the next word. */
const TYPING_QUIET_MS = 60_000;

/** After a dropped connection. */
const RETRY_MS = 60_000;

type AutoPublishState = {
  isTyping: boolean;
  /** The last try did not reach the server. */
  hasFailed: boolean;
};

/** How long to wait from now, or from the next edit if there is one. */
export function getAutoPublishDelay({ isTyping, hasFailed }: AutoPublishState): number {
  if (hasFailed) return RETRY_MS;
  return isTyping ? TYPING_QUIET_MS : AUTO_PUBLISH_QUIET_MS;
}
