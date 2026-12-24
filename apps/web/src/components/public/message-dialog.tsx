'use client';

import { MESSAGE_LIMITS } from '@folix/schema';
import { CircleCheck, MessageSquare, X } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useId, useRef, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/config/routes';
import { sendMessageAction } from '@/server/engagement/send-message.action';

type FieldErrors = Partial<Record<'name' | 'email' | 'body', string>>;

const TEXTAREA =
  'w-full resize-none rounded-xl border border-input bg-card px-3.5 py-3 text-base transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive md:text-sm';

/**
 * "Send a message": a button in the public page's footer that opens a small form in a modal
 * dialog. The message lands in the owner's Folix dashboard. A native `<dialog>`, so focus is
 * held inside, Escape closes it and the page behind is inert, with no extra code.
 */
export function MessageDialog({ slug, ownerName }: { slug: string; ownerName: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ids = { name: useId(), email: useId(), body: useId(), title: useId() };
  const [values, setValues] = useState({ name: '', email: '', body: '', website: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [isSent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();
  const firstName = ownerName.trim().split(/\s+/)[0] || 'the owner';

  function open() {
    if (isSent) {
      setSent(false);
      setValues({ name: values.name, email: values.email, body: '', website: '' });
    }
    dialogRef.current?.showModal();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setFailure(null);
    startTransition(async () => {
      try {
        const result = await sendMessageAction({ slug, ...values });
        if (result.ok) {
          setErrors({});
          setSent(true);
          return;
        }
        const fields = result.error.fieldErrors ?? {};
        setErrors({ name: fields.name?.[0], email: fields.email?.[0], body: fields.body?.[0] });
        setFailure(result.error.code === 'validation' ? null : result.error.message);
      } catch {
        setFailure('The message did not send. Check your connection and try again.');
      }
    });
  }

  const set = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-foreground"
      >
        <MessageSquare aria-hidden="true" className="size-3" />
        Send {firstName} a message
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={ids.title}
        onClick={(event) => {
          // A click on the backdrop (the dialog element itself, outside the panel) closes it.
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto w-[min(100%-2rem,30rem)] rounded-3xl border border-border bg-background p-0 text-foreground shadow-soft backdrop:bg-foreground/40 backdrop:backdrop-blur-[2px]"
      >
        <div className="relative p-6 sm:p-7">
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
            className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>

          {isSent ? (
            <div role="status" className="py-4">
              <CircleCheck aria-hidden="true" className="size-6 text-success" />
              <p id={ids.title} className="mt-4 font-display text-2xl font-semibold tracking-tight">
                Sent. {firstName} will see it soon.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {values.email
                  ? `If they reply, it will come to ${values.email}.`
                  : 'You left no email, so they cannot write back.'}
              </p>
              <Button className="mt-6" variant="outline" onClick={() => dialogRef.current?.close()}>
                Close
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <h2 id={ids.title} className="font-display text-2xl font-semibold tracking-tight">
                  Write to {firstName}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  It goes to their Folix inbox. Your network address is never shown to them.{' '}
                  <Link href={ROUTES.privacy} target="_blank" className="underline underline-offset-4">
                    Privacy
                  </Link>
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={ids.name}>Your name</Label>
                  <Input
                    id={ids.name}
                    value={values.name}
                    onChange={set('name')}
                    maxLength={MESSAGE_LIMITS.nameMax}
                    autoComplete="name"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                  />
                  {errors.name ? (
                    <p id={`${ids.name}-error`} className="text-xs text-destructive">
                      {errors.name}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={ids.email}>Email (to get a reply)</Label>
                  <Input
                    id={ids.email}
                    type="email"
                    value={values.email}
                    onChange={set('email')}
                    maxLength={MESSAGE_LIMITS.emailMax}
                    autoComplete="email"
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? `${ids.email}-error` : undefined}
                  />
                  {errors.email ? (
                    <p id={`${ids.email}-error`} className="text-xs text-destructive">
                      {errors.email}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <Label htmlFor={ids.body}>Message</Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {values.body.length} / {MESSAGE_LIMITS.bodyMax}
                  </span>
                </div>
                <textarea
                  id={ids.body}
                  rows={5}
                  value={values.body}
                  onChange={set('body')}
                  maxLength={MESSAGE_LIMITS.bodyMax}
                  aria-invalid={errors.body ? true : undefined}
                  aria-describedby={errors.body ? `${ids.body}-error` : undefined}
                  className={TEXTAREA}
                />
                {errors.body ? (
                  <p id={`${ids.body}-error`} className="text-xs text-destructive">
                    {errors.body}
                  </p>
                ) : null}
              </div>

              {/* Hidden from people and assistive technology. Only bots fill it in. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={values.website}
                onChange={set('website')}
                className="absolute -left-[9999px] size-px opacity-0"
              />

              {failure ? (
                <p role="alert" className="text-sm text-destructive">
                  {failure}
                </p>
              ) : null}
              <Button type="submit" variant="brand" className="w-full" disabled={isPending}>
                {isPending ? 'Sending...' : 'Send message'}
              </Button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
