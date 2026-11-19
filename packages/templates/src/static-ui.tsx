import type { TemplateUi, TextProps } from './types';

/** Public rendering of a text field: plain markup, and nothing at all when the field is empty. */
function StaticText({ value, as: Tag = 'span', className }: TextProps) {
  if (value.trim() === '') return null;
  return <Tag className={className}>{value}</Tag>;
}

function Nothing() {
  return null;
}

/** The `ui` for the public page: no editing, no extra markup, no client JavaScript. */
export const STATIC_UI: TemplateUi = {
  isEditing: false,
  Text: StaticText,
  ItemActions: Nothing,
  AddItem: Nothing,
};
