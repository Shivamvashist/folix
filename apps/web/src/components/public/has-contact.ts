import type { PublicContent } from '@folix/schema';

/** Whether the page shows its Contact section, which is where visitors write to the owner. */
export function hasContact(content: PublicContent): boolean {
  return content.sections.some((section) => section.id === 'contact' && section.isVisible);
}
