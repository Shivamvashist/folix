/** The links a page may contain. No Zod in this file: templates use it in the visitor's browser. */
export const SAFE_URL_PATTERN = /^(https?:\/\/|mailto:)/i;

/** Makes a link safe to render: anything that is not http, https or mailto becomes empty. */
export function toSafeUrl(url: string): string {
  return SAFE_URL_PATTERN.test(url) ? url : '';
}
