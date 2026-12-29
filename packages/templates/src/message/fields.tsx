'use client';

import type { MessageErrors, MessageField } from '@folix/schema';
import type { HTMLInputAutoCompleteAttribute, ReactNode } from 'react';

import type { MessageLook } from './look';

type SmallFieldProps = {
  id: string;
  name: MessageField;
  label: string;
  type?: 'text' | 'email';
  autoComplete: HTMLInputAutoCompleteAttribute;
  maxLength: number;
  isLocked: boolean;
  errors: MessageErrors;
  look: Required<MessageLook>;
  onChange: (name: MessageField) => void;
};

/** One of the two short fields, with its name over it and its complaint under it. */
export function SmallField({
  id,
  name,
  label,
  type = 'text',
  isLocked,
  errors,
  look,
  onChange,
  ...input
}: SmallFieldProps) {
  const error = errors[name];
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={`block ${look.small}`}>
        {label}
      </label>
      <input
        {...input}
        id={id}
        name={name}
        type={type}
        readOnly={isLocked}
        aria-required={name === 'name'}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? toErrorId(id) : undefined}
        onChange={() => onChange(name)}
        className={`block h-11 w-full min-w-0 bg-transparent outline-none select-text ${look.field}`}
      />
      <Complaint id={toErrorId(id)}>{error}</Complaint>
    </div>
  );
}

export const toErrorId = (id: string) => `${id}-error`;

type ComplaintProps = { id?: string; role?: 'alert'; children: ReactNode };

/** What is wrong, in the page's own colour with a sign in front: red may not be readable here. */
export function Complaint({ id, role, children }: ComplaintProps) {
  if (!children) return null;
  return (
    <p id={id} role={role} className="mt-2 flex items-start gap-2 text-sm font-medium">
      <span
        aria-hidden="true"
        className="mt-px grid size-4.5 shrink-0 place-items-center rounded-full border border-current text-xs leading-none"
      >
        !
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}
