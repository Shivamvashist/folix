'use client';

import { MESSAGE_SEARCH_MAX, type MessageView } from '@folix/schema';
import { ArrowDownUp, PanelsTopLeft, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';

import type { MessageFilters } from '@/components/messages/use-messages';
import { ChoicePills } from '@/components/shared/choice-pills';
import { Select } from '@/components/ui/select';

const ALL_PAGES = 'all';
const ORDERS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
] as const;

export type MessagePageOption = { id: string; name: string };

type MessageFiltersBarProps = {
  filters: Omit<MessageFilters, 'search'>;
  /** What is typed, before it is searched for. */
  typed: string;
  pages: readonly MessagePageOption[];
  unreadCount: number;
  onChange: (change: Partial<Omit<MessageFilters, 'search'>>) => void;
  onType: (typed: string) => void;
};

/** Which messages to show: words to look for, a view, one page or all, and the order. */
export function MessageFiltersBar({
  filters,
  typed,
  pages,
  unreadCount,
  onChange,
  onType,
}: MessageFiltersBarProps) {
  const views: { value: MessageView; label: ReactNode }[] = [
    { value: 'inbox', label: 'Inbox' },
    {
      value: 'unread',
      label: (
        <>
          Unread
          {unreadCount > 0 ? (
            <span className="rounded-full bg-brand px-1.5 text-xs leading-5 font-semibold text-brand-foreground tabular-nums">
              {unreadCount}
            </span>
          ) : null}
        </>
      ),
    },
    { value: 'archived', label: 'Archived' },
  ];

  return (
    <div className="space-y-2.5 border-b border-border p-3">
      <label className="flex h-11 items-center gap-2.5 rounded-xl border border-input bg-background px-3.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40">
        <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <input
          type="search"
          value={typed}
          maxLength={MESSAGE_SEARCH_MAX}
          onChange={(event) => onType(event.target.value)}
          aria-label="Search your messages"
          placeholder="Search names, emails, words"
          className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {typed ? (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={() => onType('')}
            className="-mr-2 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </label>

      <ChoicePills
        label="Show"
        options={views}
        value={filters.view}
        onChange={(view) => onChange({ view })}
        className="[&>button]:flex-1 [&>button]:justify-center"
      />

      <div className="flex gap-2">
        {pages.length > 1 ? (
          <Select
            label="Page"
            icon={PanelsTopLeft}
            options={[
              { value: ALL_PAGES, label: 'All pages' },
              ...pages.map((page) => ({ value: page.id, label: page.name })),
            ]}
            value={filters.portfolioId ?? ALL_PAGES}
            onChange={(id) => onChange({ portfolioId: id === ALL_PAGES ? null : id })}
            className="flex-1"
          />
        ) : null}
        <Select
          label="Order"
          icon={ArrowDownUp}
          options={ORDERS}
          value={filters.sort}
          onChange={(sort) => onChange({ sort })}
          className="flex-1"
        />
      </div>
    </div>
  );
}
