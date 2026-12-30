'use client';

import { Check, LoaderCircle, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { Input } from '@/components/ui/input';
import type { Address, AddressStatus } from '@/hooks/use-address';
import { cn } from '@/lib/utils';

type AddressFieldProps = {
  id: string;
  address: Address;
  /** The id of the `AddressMessage` below it. */
  statusId: string;
  onEdit?: () => void;
  isDisabled?: boolean;
  /** In front of the address, such as a padlock. */
  icon?: ReactNode;
  className?: string;
  /** For the letters of the address, the part before it included. */
  textClassName?: string;
};

/**
 * Where a portfolio's address is typed. The whole field is one thing to the eye, `folix/` and the answer
 * included, so its border and ring go around all of it and the input inside has none of its own.
 */
export function AddressField({
  id,
  address,
  statusId,
  onEdit,
  isDisabled,
  icon,
  className,
  textClassName,
}: AddressFieldProps) {
  return (
    <div
      className={cn(
        'flex items-center rounded-xl border border-input bg-card pl-3.5 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20',
        className,
      )}
    >
      {icon}
      <span
        aria-hidden="true"
        className={cn('font-mono text-base text-muted-foreground md:text-sm', textClassName)}
      >
        folix/
      </span>
      <Input
        id={id}
        value={address.value}
        onChange={(event) => {
          address.setValue(event.target.value);
          onEdit?.();
        }}
        disabled={isDisabled}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        placeholder="your-name"
        aria-invalid={address.isWrong || undefined}
        aria-describedby={statusId}
        className={cn(
          'border-0 bg-transparent pr-1 pl-0.5 font-mono focus-visible:ring-0 aria-invalid:ring-0',
          textClassName,
        )}
      />
      <span aria-hidden="true" className="flex w-9 shrink-0 justify-center">
        {address.isWrong ? (
          <X className="size-4 text-destructive" />
        ) : address.isChecking ? (
          <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
        ) : address.isFree ? (
          <Check className="size-4 text-success" />
        ) : null}
      </span>
    </div>
  );
}

/** What there is to say about the address, under its field. It keeps its line when there is nothing. */
export function AddressMessage({
  id,
  status,
  className,
}: {
  id: string;
  status: AddressStatus | null;
  className?: string;
}) {
  return (
    <p
      id={id}
      role="status"
      className={cn(
        'min-h-5 text-sm',
        status?.tone === 'bad' && 'text-destructive',
        status?.tone === 'good' && 'text-success',
        status?.tone === 'neutral' && 'text-muted-foreground',
        className,
      )}
    >
      {status?.text}
    </p>
  );
}

type AddressIdeasProps = {
  ideas: readonly string[];
  onPick: (slug: string) => void;
  className?: string;
};

/** Other addresses to try when the one they want is somebody else's. */
export function AddressIdeas({ ideas, onPick, className }: AddressIdeasProps) {
  return (
    <div role="group" aria-label="Addresses to try" className={cn('flex flex-wrap gap-1.5', className)}>
      {ideas.map((idea) => (
        <button
          key={idea}
          type="button"
          onClick={() => onPick(idea)}
          className="relative h-8 max-w-full truncate rounded-full border border-border bg-background px-3 font-mono text-xs transition-colors outline-none after:absolute after:-inset-y-1.5 hover:border-foreground/40 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {idea}
        </button>
      ))}
    </div>
  );
}
