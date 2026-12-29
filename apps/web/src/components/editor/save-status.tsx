import type { SaveState } from '@/hooks/use-autosave';
import { cn } from '@/lib/utils';

const LABELS: Record<SaveState, string> = {
  saved: 'Saved',
  unsaved: 'Unsaved',
  saving: 'Saving',
  error: 'Not saved',
  signedOut: 'Not saved',
  conflict: 'Conflict',
};

/** Whether the draft is stored, as a dot and a word. */
export function SaveStatus({ state, className }: { state: SaveState; className?: string }) {
  const isWorking = state === 'unsaved' || state === 'saving';
  return (
    <p
      role="status"
      className={cn(
        'flex items-center gap-2 text-sm',
        !isWorking && state !== 'saved' && 'text-destructive',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          state === 'saved'
            ? 'bg-success'
            : isWorking
              ? 'animate-pulse bg-muted-foreground'
              : 'bg-destructive',
        )}
      />
      {LABELS[state]}
    </p>
  );
}
