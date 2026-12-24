'use client';

import type { ReportReason } from '@folix/db';
import { type FormEvent, useId, useState } from 'react';

import { ReasonPicker } from '@/components/moderation/reason-picker';
import { useModeration } from '@/components/moderation/use-moderation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Takes down a page nobody has reported here, such as one named in an email. */
export function TakeDownForm({ onDone }: { onDone: (message: string) => void }) {
  const addressId = useId();
  const [address, setAddress] = useState('');
  const [reason, setReason] = useState<ReportReason>('other');
  const [isConfirming, setIsConfirming] = useState(false);
  const { run, isPending, failure } = useModeration(() => {
    onDone(`folix/${slug} is offline.`);
    setAddress('');
    setIsConfirming(false);
  });
  // People paste the whole link. The address is its last part.
  const slug =
    address
      .trim()
      .replace(/[?#].*$/, '')
      .replace(/\/+$/, '')
      .split('/')
      .pop()
      ?.toLowerCase() ?? '';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (slug === '' || isPending) return;
    if (isConfirming) run({ kind: 'takeDown', target: { slug }, reason });
    else setIsConfirming(true);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="max-w-md space-y-2">
        <Label htmlFor={addressId}>Address or link</Label>
        <Input
          id={addressId}
          value={address}
          maxLength={300}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="shivam"
          onChange={(event) => {
            setAddress(event.target.value);
            setIsConfirming(false);
          }}
        />
      </div>
      <ReasonPicker value={reason} onChange={setReason} />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          variant={isConfirming ? 'destructive' : 'outline'}
          disabled={slug === '' || isPending}
        >
          {isPending ? 'Working...' : isConfirming ? `Yes, take down folix/${slug}` : 'Take down'}
        </Button>
        {isConfirming ? (
          <Button variant="ghost" disabled={isPending} onClick={() => setIsConfirming(false)}>
            Cancel
          </Button>
        ) : null}
      </div>
      {failure ? (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      ) : null}
    </form>
  );
}
