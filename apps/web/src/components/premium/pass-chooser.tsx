'use client';

import { PASS_IDS, type PassId } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { Check, LoaderCircle } from 'lucide-react';
import { useState } from 'react';

import { PassTicket } from '@/components/premium/pass-ticket';
import { ChoicePills } from '@/components/shared/choice-pills';
import { KeyButton } from '@/components/shared/key-button';
import { Highlight } from '@/components/shared/marks';
import { PASSES, SUGGESTED_PASS } from '@/config/premium';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { formatLongDay } from '@/lib/format';
import { wantPassAction } from '@/server/premium/want-pass.action';

type PassChooserProps = {
  name: string;
  email: string;
  wanted: PassId | null;
  /** They had one before, and it has ended. */
  hadPass: boolean;
  /** When the pass that is running ends, for somebody who may want more time. */
  runsUntil?: string;
};

/**
 * Choosing a pass: the length is dealt onto the ticket. While there is no price, the key keeps one for
 * them, and the words beside it say exactly that.
 */
export function PassChooser({ name, email, wanted, hadPass, runsUntil }: PassChooserProps) {
  const [pass, setPass] = useState<PassId>(wanted ?? SUGGESTED_PASS);
  const [kept, setKept] = useState(wanted);
  const { price, line } = PASSES[pass];
  const want = useMutation({
    meta: { changes: [] },
    mutationFn: async (wantedPass: PassId) => {
      const result = await wantPassAction({ pass: wantedPass });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
    onSuccess: (_, wantedPass) => setKept(wantedPass),
  });
  const isKept = kept === pass;
  const failure = toFailureMessage(want.error);

  return (
    <section className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
      <div className="lg:order-last">
        <PassTicket
          label={hadPass || runsUntil ? 'Another' : 'Good for'}
          title={PASSES[pass].name}
          name={name}
          stamp={isKept ? 'Kept for you' : null}
        />
      </div>
      <div>
        {runsUntil ? (
          <h2 className="font-display text-title font-semibold">
            Stay a <Highlight>little longer.</Highlight>
          </h2>
        ) : (
          <h1 className="font-display text-title font-semibold">
            One pass. <Highlight>Everything</Highlight> in it.
          </h1>
        )}
        <p className="mt-4 max-w-md text-lead text-muted-foreground">
          {runsUntil
            ? `A new pass starts when this one ends, on ${formatLongDay(runsUntil)}. No day is lost.`
            : 'Every template, your own address, and a page with only your name on it. You pay once, and it ends by itself.'}
        </p>

        <ChoicePills
          label="How long"
          options={PASS_IDS.map((id) => ({ value: id, label: PASSES[id].name }))}
          value={pass}
          onChange={(next) => {
            setPass(next);
            want.reset();
          }}
          className="mt-8 w-max"
        />
        <p className="mt-3 min-h-6 text-muted-foreground">
          {price ? <strong className="mr-2 font-semibold text-foreground">{price}</strong> : null}
          {line}
        </p>

        <div className="mt-7">
          <KeyButton
            tone="brand"
            isDown={want.isPending || isKept}
            disabled={want.isPending || isKept}
            onClick={() => want.mutate(pass)}
            className="h-14 text-lg"
          >
            {want.isPending ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : isKept ? (
              <Check aria-hidden="true" />
            ) : null}
            {isKept ? 'Kept for you' : `Keep ${PASSES[pass].name} for me`}
          </KeyButton>
        </div>
        <p role={failure ? 'alert' : 'status'} className="mt-4 max-w-md text-sm leading-relaxed">
          {failure ? (
            <span className="text-destructive">{failure}</span>
          ) : isKept ? (
            <span className="text-muted-foreground">
              We write to <span className="break-all text-foreground">{email}</span> on the day passes go on
              sale. Nothing has been charged, and nothing will be unless you say so then.
            </span>
          ) : (
            <span className="text-muted-foreground">
              Passes are not on sale yet. Press it, and you are the first to hear when they are. It costs
              nothing and binds you to nothing.
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
