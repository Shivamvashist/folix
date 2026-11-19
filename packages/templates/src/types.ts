import type { ContentPath, PortfolioContent, TemplateId, Theme } from '@folix/schema';
import type { ComponentType } from 'react';

/**
 * The contract every template follows.
 *
 * A template is a pure component of `content` and `theme`. It never fetches data. It renders
 * every piece of editable text through `ui.Text`, and marks lists with `ui.AddItem` and
 * `ui.ItemActions`. On the public page those render plain markup. In the editor they render
 * the same markup, made editable. That is why editing happens on the real page and why a
 * template needs no editor code of its own.
 */

export type TextTag = 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div' | 'li' | 'dd';

export type TextProps = {
  /** Where the text lives in the content document. */
  path: ContentPath;
  value: string;
  /** What this field is, for screen readers in the editor: "Headline", "Project title". */
  label: string;
  as?: TextTag;
  className?: string;
  /** Shown in the editor when the field is empty. An empty field renders nothing publicly. */
  placeholder?: string;
  /** Allows line breaks to be typed. Single-line fields commit on Enter. */
  isMultiline?: boolean;
};

export type ItemActionsProps = {
  /** The list the item belongs to. */
  list: ContentPath;
  index: number;
  /** What one item is called: "project", "role". */
  label: string;
  className?: string;
};

export type AddItemProps = {
  list: ContentPath;
  /** The button text: "Add project". */
  label: string;
  className?: string;
};

export type TemplateUi = {
  isEditing: boolean;
  Text: ComponentType<TextProps>;
  /** Move and remove controls for one list item. Place inside an element with the `group` class. */
  ItemActions: ComponentType<ItemActionsProps>;
  AddItem: ComponentType<AddItemProps>;
};

export type TemplateProps = {
  content: PortfolioContent;
  theme: Theme;
  ui: TemplateUi;
};

export type TemplateDefinition = {
  id: TemplateId;
  name: string;
  /** One line shown in the template picker. */
  description: string;
  /** Whether the template is light or dark, so the editor can frame it. */
  tone: 'light' | 'dark';
  Component: ComponentType<TemplateProps>;
};
