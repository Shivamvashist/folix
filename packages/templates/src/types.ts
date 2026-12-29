import type {
  ContentPath,
  MessageDraft,
  MessageErrors,
  PortfolioContent,
  TemplateId,
  Theme,
} from '@folix/schema';
import type { ComponentType, ReactNode } from 'react';

/**
 * The contract every template follows.
 *
 * A template is a pure component of `content` and `theme`. It never fetches data. It renders
 * every piece of editable text through `ui.Text`, and marks lists with `ui.AddItem` and
 * `ui.ItemActions`. On the public page those render plain markup. In the editor they render
 * the same markup, made editable. That is why editing happens on the real page and why a
 * template needs no editor code of its own.
 *
 * Its contact section holds a `MessageBox` (message/message-box.tsx), so a visitor can write to
 * the owner without leaving the page.
 *
 * Inside the app, bars of the app's own cover the top of the window. The page around a template
 * says how much in the CSS variable `--page-top`, so whatever sticks to the window adds it to
 * its `top`. On a published page nothing sets it: write `var(--page-top, 0px)`.
 */

export type TextTag = 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div' | 'li' | 'dt' | 'dd';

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

export type MessageResult =
  | { ok: true }
  /** `errors` belong to a field, `failure` to the whole message. */
  | { ok: false; errors?: MessageErrors; failure?: string };

/** The line from the page to its owner. The app decides where a message really goes. */
export type MessageLine = {
  /** Resolves when the message has arrived, or says why it did not. */
  send: (draft: MessageDraft) => Promise<MessageResult>;
  /** Small print under the fields: where the message goes, or that nothing is sent here. */
  note: ReactNode;
};

export type TemplateUi = {
  isEditing: boolean;
  /** Null when the owner takes no messages: then the page has no message box. */
  messages: MessageLine | null;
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

/** The groups the template gallery and the editor show. Details live in collections.ts. */
export type CollectionId = 'quiet' | 'glance' | 'touch' | 'worlds' | 'dark';

export type TemplateDefinition = {
  id: TemplateId;
  name: string;
  /** One line shown in the template picker. */
  description: string;
  /** Whether the template is light or dark, so the editor can frame it. */
  tone: 'light' | 'dark';
  /** The one collection it belongs to. */
  collection: CollectionId;
  /** One to three characters that stand for the template where a picture does not fit. */
  mark: string;
  /**
   * How it feels, each 0 to 1. `energy` runs from still to playful, `tech` from warm paper to
   * technical. The gallery uses it to suggest a match, so spread the values out.
   */
  mood: { energy: number; tech: number };
  Component: ComponentType<TemplateProps>;
};
