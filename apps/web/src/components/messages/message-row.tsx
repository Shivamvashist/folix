import { SenderAvatar } from '@/components/messages/sender-avatar';
import type { ListedMessage } from '@/components/messages/use-messages';
import { formatShortDay } from '@/lib/format';
import { splitMatches } from '@/lib/split-matches';
import { cn } from '@/lib/utils';

/** The id of a message's row, for the way back from the message to the list. */
export const getRowId = (messageId: string) => `message-${messageId}`;

type MessageRowProps = {
  message: ListedMessage;
  search: string;
  isOpen: boolean;
  /** Which page it came from. Left out when there is only one. */
  pageName: string | null;
  onOpen: () => void;
};

export function MessageRow({ message, search, isOpen, pageName, onOpen }: MessageRowProps) {
  const isUnread = message.status === 'unread';
  // Found in the address only: show the address, or nobody knows why it is here.
  const isEmailMatch =
    search !== '' &&
    splitMatches(message.senderEmail, search).some((part) => part.isMatch) &&
    ![message.senderName, message.body].some((text) =>
      splitMatches(text, search).some((part) => part.isMatch),
    );

  return (
    <li>
      <button
        id={getRowId(message.id)}
        type="button"
        aria-current={isOpen ? 'true' : undefined}
        onClick={onOpen}
        className={cn(
          'relative flex w-full gap-3 px-4 py-3.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
          isOpen ? 'bg-accent' : 'hover:bg-accent/60',
        )}
      >
        {isOpen ? (
          <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand" />
        ) : null}
        <SenderAvatar name={message.senderName} isUnread={isUnread} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className={cn('truncate text-sm', isUnread ? 'font-semibold' : 'font-medium')}>
              <Marked text={message.senderName} search={search} />
            </span>
            <time dateTime={message.createdAt} className="shrink-0 text-xs text-muted-foreground">
              {formatShortDay(message.createdAt)}
            </time>
          </span>
          <span
            className={cn(
              'mt-0.5 line-clamp-2 text-sm wrap-anywhere',
              isUnread ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            <Marked text={isEmailMatch ? message.senderEmail : message.body} search={search} isShort />
          </span>
          {pageName ? (
            <span className="mt-1 block truncate font-mono text-[0.6875rem] text-muted-foreground">
              {pageName}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
}

/** A text with what was searched for under a highlighter. */
function Marked({ text, search, isShort }: { text: string; search: string; isShort?: boolean }) {
  return splitMatches(text, search, { isShort }).map((part, index) =>
    part.isMatch ? (
      <mark key={index} className="rounded-[3px] bg-brand text-brand-foreground">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
