import { cn } from '@/lib/utils';

/** The first letter of who wrote, on lime while the message is unread. */
export function SenderAvatar({ name, isUnread = false }: { name: string; isUnread?: boolean }) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold uppercase transition-colors duration-300',
        isUnread ? 'bg-brand text-brand-foreground' : 'bg-muted text-muted-foreground',
      )}
    >
      <span aria-hidden="true">{[...name.trim()][0] ?? '?'}</span>
      {isUnread ? <span className="sr-only">Unread</span> : null}
    </span>
  );
}
