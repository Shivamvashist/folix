/**
 * How a template dresses the message box. Each class string replaces the plain one below, so a
 * template never has to undo anything. The box takes its text colour from the page around it.
 */
export type MessageLook = {
  /** Around the fields and the button. */
  frame?: string;
  /** The words over the box. */
  label?: string;
  /** The message itself. Keep the text at 16 pixels or more, or an iPhone zooms in. */
  message?: string;
  /** The two small fields, for a name and an address. */
  field?: string;
  /** Small print, and the names of the small fields. */
  small?: string;
  /** The row with the button. */
  row?: string;
  /** Corners and font of the button. */
  send?: string;
};

export const PLAIN_LOOK: Required<MessageLook> = {
  frame:
    'rounded-2xl border border-current/25 p-3 transition-colors duration-200 focus-within:border-current/70',
  label: 'mb-3 block font-medium',
  message: 'min-h-20 px-2 py-1.5 text-[1.0625rem] leading-relaxed placeholder:text-current/65',
  field:
    'border-b border-current/30 text-base placeholder:text-current/65 focus:border-current focus:shadow-[0_1px_0_0_currentColor] aria-invalid:border-current',
  small: 'text-sm text-current/75',
  row: 'mt-3 flex justify-end',
  send: 'rounded-xl',
};
