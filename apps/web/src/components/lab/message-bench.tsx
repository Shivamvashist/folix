'use client';

import type { AccentId } from '@folix/schema';
import {
  DEMO_UI,
  FoldSend,
  getThemeStyle,
  MessageBox,
  PullSend,
  type SendProps,
  SignalSend,
  StampSend,
} from '@folix/templates/lab';
import { type ComponentType, useState } from 'react';

import { Specimen } from '@/components/lab/specimen';

const MESSAGE = 'packages/templates/src/message';

type Kind = {
  id: string;
  name: string;
  hint: string;
  file: string;
  Send: ComponentType<SendProps>;
};

const KINDS: readonly [Kind, ...Kind[]] = [
  {
    id: 'fold',
    name: 'Paper plane',
    hint: 'A corner lifts as you come near. It folds, waits, and flies once the message is there.',
    file: `${MESSAGE}/fold-send.tsx`,
    Send: FoldSend,
  },
  {
    id: 'stamp',
    name: 'Stamp',
    hint: 'The stamp lands with a thump. Arriving adds a postmark with the real date.',
    file: `${MESSAGE}/stamp-send.tsx`,
    Send: StampSend,
  },
  {
    id: 'pull',
    name: 'Slingshot',
    hint: 'Draw the stone back and let go, or press. It circles the target until there is news.',
    file: `${MESSAGE}/pull-send.tsx, ${MESSAGE}/use-pull.ts`,
    Send: PullSend,
  },
  {
    id: 'signal',
    name: 'Signal lamp',
    hint: 'Taps out the name of whoever writes, in real Morse code.',
    file: `${MESSAGE}/signal-send.tsx, ${MESSAGE}/morse.ts`,
    Send: SignalSend,
  },
];

type MessageBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The message box of every template, with the four send buttons it can have. */
export function MessageBench({ accent, className, titleClassName }: MessageBenchProps) {
  const [kind, setKind] = useState<Kind>(KINDS[0]);

  return (
    <section
      aria-labelledby="lab-message"
      style={getThemeStyle({ accent }, 'light')}
      className={`bg-card text-card-foreground ${className}`}
    >
      <h2 id="lab-message" className={titleClassName}>
        Send a message
      </h2>
      <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2">
        {KINDS.map(({ id, name, hint, file, Send }) => (
          <Specimen key={id} name={name} hint={hint} file={file}>
            <SendBench Send={Send} />
          </Specimen>
        ))}
        <Specimen
          name="The whole box"
          hint="One box until you go to write, then the rest unfolds. Leave something out, or write and send."
          file={`${MESSAGE}/message-box.tsx`}
          className="sm:col-span-2"
        >
          <div className="w-full max-w-lg py-6">
            <div role="group" aria-label="Button" className="mb-8 flex flex-wrap gap-x-5 gap-y-1">
              {KINDS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === kind.id}
                  onClick={() => setKind(item)}
                  className="min-h-11 text-sm underline-offset-4 outline-none focus-visible:underline aria-pressed:font-semibold aria-pressed:underline"
                >
                  {item.name}
                </button>
              ))}
            </div>
            <MessageBox key={kind.id} ui={DEMO_UI} name="Shivam" Send={kind.Send} />
          </div>
        </Specimen>
      </div>
    </section>
  );
}

const ARRIVES_AFTER_MS = 2600;
const REFUSED_AFTER_MS = 1800;
const SAYS_SENT_MS = 2600;

/** One button on its own, with a message that arrives and one that does not. */
function SendBench({ Send }: { Send: ComponentType<SendProps> }) {
  const [state, setState] = useState<SendProps['state']>('idle');
  const [refusals, setRefusals] = useState(0);
  const [at, setAt] = useState<Date | null>(null);
  const [isRefused, setIsRefused] = useState(false);

  function send() {
    if (state === 'sending' || state === 'sent') return;
    setAt(new Date());
    setState('sending');
    if (isRefused) {
      setTimeout(() => {
        setState('failed');
        setRefusals((count) => count + 1);
      }, REFUSED_AFTER_MS);
      return;
    }
    setTimeout(() => setState('sent'), ARRIVES_AFTER_MS);
    setTimeout(() => setState('idle'), ARRIVES_AFTER_MS + SAYS_SENT_MS);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="flex w-full max-w-72 flex-col items-center gap-6 pt-8"
    >
      <Send state={state} refusals={refusals} isDisabled={false} to="Shivam" from="Shivam" at={at} />
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isRefused}
          onChange={(event) => setIsRefused(event.target.checked)}
          className="size-4 accent-current"
        />
        Let it fail
      </label>
    </form>
  );
}
