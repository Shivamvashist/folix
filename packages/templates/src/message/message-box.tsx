'use client';

import { MESSAGE_LIMITS, type MessageDraft, type MessageField } from '@folix/schema';
import { type ComponentType, type KeyboardEvent, useId, useRef, useState } from 'react';

import { getFirstName } from '../parts';
import type { MessageLine, TemplateUi } from '../types';
import { Complaint, SmallField, toErrorId } from './fields';
import { type MessageLook, PLAIN_LOOK } from './look';
import type { SendProps } from './send-button';
import { ThankYou } from './thank-you';
import { useIsReady } from './use-is-ready';
import { useMessageForm } from './use-message-form';

type MessageBoxProps = {
  ui: TemplateUi;
  /** The owner's name, as the page has it. */
  name: string;
  /** The button: `FoldSend`, `StampSend`, `PullSend` or `SignalSend`. */
  Send: ComponentType<SendProps>;
  look?: MessageLook;
  label?: string;
  className?: string;
  /** Called once a message has arrived, for a template that wants to cheer. */
  onSent?: () => void;
};

/**
 * Where a visitor writes to the owner, in the contact section of every template. It starts as
 * one box and a button. The rest unfolds once somebody goes to write. The template gives it a
 * look and picks the button. The owner can take it away, and then nothing renders.
 */
export function MessageBox({ ui, ...props }: MessageBoxProps) {
  if (!ui.messages) return null;
  return <Box {...props} line={ui.messages} isStill={ui.isEditing} />;
}

type BoxProps = Omit<MessageBoxProps, 'ui'> & {
  line: MessageLine;
  /** In the editor the box shows where it will be, and does nothing. */
  isStill: boolean;
};

/** From how many characters before the limit the visitor is told. */
const WARN_AT = 200;

function Box({
  line,
  isStill,
  name,
  Send,
  look,
  label = 'Leave me a message',
  className = '',
  onSent,
}: BoxProps) {
  const id = useId();
  const element = useRef<HTMLFormElement>(null);
  const isReady = useIsReady();
  const [isOpen, setIsOpen] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const { state, errors, failure, parcel, refusals, submit, clearError, startAgain } = useMessageForm(
    line,
    onSent,
  );
  const looks = { ...PLAIN_LOOK, ...look };
  const to = getFirstName(name);
  const isDone = state === 'done';
  const isLocked = state === 'sending' || state === 'sent' || isDone;

  async function send(form: HTMLFormElement) {
    setIsOpen(true);
    const wrong = await submit(readDraft(form));
    if (wrong) getField(form, wrong).focus();
  }

  function writeAnother() {
    const form = element.current;
    if (!form) return;
    // The name and the address stay. Only the message was used up.
    getField(form, 'body').value = '';
    setLeft(null);
    startAgain();
    // The form is hidden until the next frame, and nothing hidden can take the focus. It comes
    // back without a transition on `visibility`, which would keep it hidden for longer.
    requestAnimationFrame(() => getField(form, 'body').focus({ preventScroll: true }));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    event.currentTarget.requestSubmit();
  }

  return (
    <div data-message-box="" className={`relative w-full overflow-x-clip text-left ${className}`}>
      {/* Without scripts nothing can be sent from here. */}
      <noscript>
        <style>{'[data-message-box]{display:none}'}</style>
      </noscript>
      <label htmlFor={`${id}-body`} className={looks.label}>
        {label}
      </label>
      <div className={`grid ${looks.frame}`}>
        <form
          ref={element}
          noValidate
          data-open={isOpen || undefined}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          onSubmit={(event) => {
            event.preventDefault();
            void send(event.currentTarget);
          }}
          className={`group/box col-start-1 row-start-1 min-w-0 duration-300 motion-reduce:transition-none ${
            isDone ? 'invisible opacity-0 transition-[opacity,visibility]' : 'transition-opacity'
          }`}
        >
          <fieldset disabled={isStill} className="@container/box min-w-0">
            <textarea
              id={`${id}-body`}
              name="body"
              rows={2}
              maxLength={MESSAGE_LIMITS.bodyMax}
              placeholder={to ? `Hi ${to}, ` : 'Hi, '}
              readOnly={isLocked}
              aria-required
              aria-invalid={errors.body ? true : undefined}
              aria-describedby={errors.body ? toErrorId(`${id}-body`) : undefined}
              onChange={(event) => {
                clearError('body');
                const rest = MESSAGE_LIMITS.bodyMax - event.currentTarget.value.length;
                setLeft(rest <= WARN_AT ? rest : null);
              }}
              className={`block [field-sizing:content] max-h-60 w-full min-w-0 resize-none bg-transparent outline-none select-text ${looks.message}`}
            />
            <Complaint id={toErrorId(`${id}-body`)}>{errors.body}</Complaint>
            {left === null ? null : <p className={`mt-1 ${looks.small}`}>{left} characters left</p>}

            <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-out group-focus-within/box:grid-rows-[1fr] group-data-open/box:grid-rows-[1fr] motion-reduce:transition-none">
              <div className="invisible -mx-1 min-h-0 overflow-hidden px-1 group-focus-within/box:visible group-data-open/box:visible">
                <div className="grid gap-x-5 gap-y-4 pt-4 @xs/box:grid-cols-2">
                  <SmallField
                    id={`${id}-name`}
                    name="name"
                    label="Your name"
                    autoComplete="name"
                    maxLength={MESSAGE_LIMITS.nameMax}
                    isLocked={isLocked}
                    errors={errors}
                    look={looks}
                    onChange={clearError}
                  />
                  <SmallField
                    id={`${id}-email`}
                    name="email"
                    type="email"
                    label="Email, for a reply"
                    autoComplete="email"
                    maxLength={MESSAGE_LIMITS.emailMax}
                    isLocked={isLocked}
                    errors={errors}
                    look={looks}
                    onChange={clearError}
                  />
                </div>
                <p className={`pt-4 pb-1 ${looks.small}`}>{line.note}</p>
              </div>
            </div>
            {/* People never see this one. Bots fill in every field they find. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="pointer-events-none absolute left-0 size-px opacity-0"
            />

            <Complaint role="alert">{failure}</Complaint>
            <div className={looks.row}>
              <Send
                state={state}
                refusals={refusals}
                isDisabled={isStill || !isReady}
                to={to}
                from={getFirstName(parcel?.draft.name ?? '')}
                at={parcel?.at ?? null}
                className={looks.send}
              />
            </div>
          </fieldset>
        </form>
        {isDone ? (
          <ThankYou
            to={to}
            email={parcel?.draft.email.trim() ?? ''}
            look={looks}
            form={element}
            onAgain={writeAnother}
          />
        ) : null}
      </div>
      <p role="status" className="sr-only">
        {state === 'sending' ? 'Sending.' : state === 'sent' || isDone ? 'Your message was sent.' : ''}
      </p>
    </div>
  );
}

function getField(form: HTMLFormElement, name: MessageField | 'website') {
  return form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;
}

function readDraft(form: HTMLFormElement): MessageDraft {
  const read = (name: MessageField | 'website') => getField(form, name).value;
  return { name: read('name'), email: read('email'), body: read('body'), website: read('website') };
}
