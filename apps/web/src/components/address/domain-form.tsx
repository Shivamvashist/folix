'use client';

import { DOMAIN_INPUT_MAX_LENGTH } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { type FormEvent, useId } from 'react';

import { useOwnAddress } from '@/components/address/own-address-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { connectDomainAction } from '@/server/addresses/connect-domain.action';

type DomainFormProps = {
  titleId: string;
  typed: string;
  onTyped: (typed: string) => void;
  onDone: () => void;
  /** Back to the domain that is there already. Null when there is none. */
  onBack: (() => void) | null;
};

/** The first step: which domain. */
export function DomainForm({ titleId, typed, onTyped, onDone, onBack }: DomainFormProps) {
  const { portfolioId, setDomain } = useOwnAddress();
  const inputId = useId();
  const messageId = useId();
  const connect = useMutation({
    mutationFn: async () => {
      const result = await connectDomainAction({ portfolioId, domain: typed });
      if (!result.ok) throw new ActionFailure(result.error.message, result.error.code);
      return result.data;
    },
    retry: retryUnlessActionFailure,
    onSuccess: (state) => {
      setDomain(state);
      onDone();
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typed.trim() !== '' && !connect.isPending) connect.mutate();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2
        id={titleId}
        className="font-display text-2xl leading-tight font-semibold tracking-tight sm:text-[1.75rem]"
      >
        Which domain is yours?
      </h2>
      <p className="mt-2.5 leading-relaxed text-muted-foreground">
        One you bought anywhere. Next we show you what to copy into its settings, and we tell you when it
        works.
      </p>
      <Label htmlFor={inputId} className="mt-6">
        Domain
      </Label>
      <Input
        id={inputId}
        autoFocus
        value={typed}
        onChange={(event) => {
          onTyped(event.target.value);
          if (connect.isError) connect.reset();
        }}
        placeholder="your-name.com"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        maxLength={DOMAIN_INPUT_MAX_LENGTH}
        aria-invalid={connect.isError || undefined}
        aria-describedby={messageId}
        className="mt-2 h-12 font-mono"
      />
      <p
        id={messageId}
        role={connect.isError ? 'alert' : undefined}
        className={connect.isError ? 'mt-2 text-sm text-destructive' : 'mt-2 text-sm text-muted-foreground'}
      >
        {toFailureMessage(connect.error) ??
          'A part of it works too, like me.your-name.com, and leaves the rest of your domain as it is.'}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          type="submit"
          size="lg"
          disabled={typed.trim() === '' || connect.isPending}
          className="max-sm:w-full"
        >
          {connect.isPending ? (
            <>
              <LoaderCircle aria-hidden="true" className="animate-spin" />
              Looking it up...
            </>
          ) : (
            'Continue'
          )}
        </Button>
        {onBack ? (
          <Button size="lg" variant="ghost" onClick={onBack} disabled={connect.isPending}>
            Back
          </Button>
        ) : null}
      </div>
    </form>
  );
}
