import { DEMO_LINE } from './message/demo-line';
import type { TemplateUi, TextProps } from './types';

/** Public rendering of a text field: plain markup, and nothing at all when the field is empty. */
function StaticText({ value, as: Tag = 'span', className }: TextProps) {
  if (value.trim() === '') return null;
  return <Tag className={className}>{value}</Tag>;
}

function Nothing() {
  return null;
}

/** The `ui` for the public page: no editing and no extra markup. The app adds the message line. */
export const STATIC_UI: TemplateUi = {
  isEditing: false,
  messages: null,
  Text: StaticText,
  ItemActions: Nothing,
  AddItem: Nothing,
};

/** For previews of a template: the message box works, but nothing leaves the page. */
export const DEMO_UI: TemplateUi = { ...STATIC_UI, messages: DEMO_LINE };
