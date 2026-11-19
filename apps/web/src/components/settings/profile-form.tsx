'use client';

import { TEXT_LIMITS } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateProfileAction } from '@/server/account/update-profile.action';

type ProfileFormProps = {
  initialName: string;
  email: string;
};

/** A failure the person can act on, carrying the server's message. Never retried. */
class ProfileFailure extends Error {}

export function ProfileForm({ initialName, email }: ProfileFormProps) {
  const router = useRouter();
  const nameId = useId();
  const emailId = useId();
  const messageId = useId();
  const [name, setName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const isDirty = name.trim() !== savedName.trim();

  const save = useMutation({
    mutationKey: ['account', 'profile'],
    mutationFn: async (nextName: string) => {
      const result = await updateProfileAction({ name: nextName });
      if (!result.ok) throw new ProfileFailure(result.error.message);
      return result.data;
    },
    retry: (failureCount, error) => !(error instanceof ProfileFailure) && failureCount < 1,
    onSuccess: (data) => {
      setName(data.name);
      setSavedName(data.name);
      // Other parts of the app (the dashboard greeting) read the name on the server.
      router.refresh();
    },
  });

  const errorMessage = save.error
    ? save.error instanceof ProfileFailure
      ? save.error.message
      : 'Your details could not be saved. Check your connection and try again.'
    : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending || !isDirty) return;
    save.mutate(name);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor={nameId}>Name</Label>
        <Input
          id={nameId}
          value={name}
          maxLength={TEXT_LIMITS.name}
          autoComplete="name"
          aria-invalid={Boolean(errorMessage) || undefined}
          aria-describedby={messageId}
          onChange={(event) => {
            setName(event.target.value);
            if (!save.isPending) save.reset();
          }}
        />
        <p className="text-sm text-muted-foreground">Used to greet you, and suggested for new portfolios.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor={emailId}>Email</Label>
        <Input id={emailId} value={email} readOnly disabled aria-describedby={`${emailId}-hint`} />
        <p id={`${emailId}-hint`} className="text-sm text-muted-foreground">
          You sign in with this address, so it cannot be changed here.
        </p>
      </div>

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={!isDirty || save.isPending}>
          {save.isPending ? 'Saving...' : 'Save changes'}
        </Button>
        <p id={messageId} role="status" className="text-sm">
          {save.isSuccess && !isDirty ? (
            <span className="flex items-center gap-1.5 text-success">
              <Check aria-hidden="true" className="size-4" />
              Saved
            </span>
          ) : errorMessage ? (
            <span className="text-destructive">{errorMessage}</span>
          ) : null}
        </p>
      </div>
    </form>
  );
}
