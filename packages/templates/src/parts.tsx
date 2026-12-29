import {
  type AiText,
  type Link,
  type PortfolioContent,
  type SectionId,
  type Subsection,
  toSafeUrl,
} from '@folix/schema';
import type { ReactNode } from 'react';

import type { TemplateUi } from './types';

/** The sections to render, in the owner's order, with hidden ones left out. */
export function getVisibleSections(content: PortfolioContent): SectionId[] {
  return content.sections.filter((section) => section.isVisible).map((section) => section.id);
}

type EditableLinkProps = {
  ui: TemplateUi;
  /** Path of the link object, such as `basics.links.0`. */
  path: string;
  link: Link;
  className?: string;
  /** Rendered after the label, such as an arrow. */
  suffix?: ReactNode;
};

/**
 * A link that is a real anchor on the public page and two editable fields (label and address)
 * in the editor. Unsafe addresses never render as a link.
 */
export function EditableLink({ ui, path, link, className, suffix }: EditableLinkProps) {
  if (ui.isEditing) {
    return (
      <span className={className}>
        <ui.Text path={`${path}.label`} value={link.label} label="Link label" placeholder="Label" />
        <span aria-hidden="true" className="opacity-40">
          {' '}
          :{' '}
        </span>
        <ui.Text
          path={`${path}.url`}
          value={link.url}
          label="Link address"
          placeholder="https://"
          className="opacity-60"
        />
      </span>
    );
  }

  const href = toSafeUrl(link.url);
  if (!href || link.label.trim() === '') return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className={className}>
      {link.label}
      {suffix}
    </a>
  );
}

type ProjectLinkProps = {
  ui: TemplateUi;
  path: string;
  url: string;
  label: string;
  className?: string;
};

/** A project's address: an anchor publicly, an editable address in the editor. */
export function ProjectLink({ ui, path, url, label, className }: ProjectLinkProps) {
  if (ui.isEditing) {
    return (
      <ui.Text
        path={path}
        value={url}
        label="Project address"
        placeholder="https:// (project link, optional)"
        className={className}
      />
    );
  }
  const href = toSafeUrl(url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className={className}>
      {label}
    </a>
  );
}

/** `01`, `02`: the two-digit numbering both templates use. */
export function toIndexLabel(index: number): string {
  return String(index + 1).padStart(2, '0');
}

/** What to call somebody: their first name, past any "Dr." or initial. Empty without a name. */
export function getFirstName(name: string): string {
  const words = name.trim().split(/\s+/);
  return words.find((word) => !word.endsWith('.')) ?? words[0] ?? '';
}

/** Whether to show what stands between two texts, such as "at" or a dot. Not with only one of them. */
export function isBetween(ui: TemplateUi, before: string, after: string): boolean {
  return ui.isEditing || (before.trim() !== '' && after.trim() !== '');
}

/** The address a contact button points to, or null when the owner hides their email or Contact. */
export function getMailto(content: PortfolioContent): string | null {
  const email = content.basics.email.trim();
  const isShown = content.contact.showEmail && getVisibleSections(content).includes('contact');
  if (!isShown || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return `mailto:${email}`;
}

/** What to call a list of plain texts in React: the same word may be in there twice. */
export const toItemKey = (item: string, index: number): string => `${item}-${index}`;

/** How a tool is compared: "React" and "react " are the same one. */
export const toToolKey = (tool: string): string => tool.trim().toLowerCase();

/** Points to render, with the index each has in the content. Empty points show only while editing. */
export function visiblePoints(ui: TemplateUi, items: readonly AiText[]): { item: AiText; index: number }[] {
  return items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => ui.isEditing || item.text.trim() !== '');
}

/** Subsections to render, with their index. One with no heading and no text shows only while editing. */
export function visibleSubsections(
  ui: TemplateUi,
  items: readonly Subsection[],
): { item: Subsection; index: number }[] {
  return items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => ui.isEditing || item.heading.trim() !== '' || item.body.text.trim() !== '');
}

/** A DOM-safe id for a list item (`work-checkout`), so it can be linked to with `#`. */
export function toAnchorId(prefix: string, id: string): string {
  return `${prefix}-${id.replace(/[^a-zA-Z0-9-]/g, '')}`;
}
