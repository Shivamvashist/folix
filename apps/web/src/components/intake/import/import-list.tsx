'use client';

import {
  addItem,
  canAddItem,
  getImportItems,
  getImportKey,
  type ImportKey,
  type ImportList as ImportListName,
  type PortfolioContent,
} from '@folix/schema';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import { describeEntry, getListPath } from '@/components/intake/import/describe-entry';
import { ImportEntry } from '@/components/intake/import/import-entry';
import type { EditImport } from '@/components/intake/import/import-field';
import { ReviewGroup } from '@/components/intake/review-group';
import { Button } from '@/components/ui/button';

type ImportListProps = {
  list: ImportListName;
  title: string;
  /** What one new entry is called on the add button, such as "project". */
  noun: string;
  content: PortfolioContent;
  leftOut: readonly ImportKey[];
  /** Whether the owner keeps this section off the page it comes from. */
  isHiddenAtSource: boolean;
  onEdit: EditImport;
  onTakenChange: (keys: readonly ImportKey[], isTaken: boolean) => void;
};

/** Every entry of one kind: tick what comes along, open one to change it, or add another. */
export function ImportList({
  list,
  title,
  noun,
  content,
  leftOut,
  isHiddenAtSource,
  onEdit,
  onTakenChange,
}: ImportListProps) {
  // Entries that were here when the screen opened stay closed; ones added now open to be filled in.
  const [knownIds] = useState(() => new Set(getImportItems(content, list).map((item) => item.id)));
  const items = getImportItems(content, list);
  const keys = items.map((item) => getImportKey(list, item.id));
  const takenCount = keys.filter((key) => !leftOut.includes(key)).length;
  const isAllTaken = takenCount === keys.length;
  const path = getListPath(list);

  return (
    <ReviewGroup
      title={title}
      description={
        isHiddenAtSource && keys.length > 0
          ? 'You keep this section hidden on that page, so it starts unticked here.'
          : undefined
      }
      action={
        keys.length > 1 ? (
          <Button
            size="sm"
            variant="ghost"
            aria-label={`${isAllTaken ? 'Leave out all' : 'Take all'}: ${title}`}
            onClick={() => onTakenChange(keys, !isAllTaken)}
          >
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {takenCount}/{keys.length}
            </span>
            {isAllTaken ? 'Leave out all' : 'Take all'}
          </Button>
        ) : null
      }
    >
      {items.length > 0 ? (
        <ul className="space-y-2.5">
          {items.map((item, index) => {
            const entry = describeEntry(content, list, index);
            const key = getImportKey(list, item.id);
            return entry ? (
              <ImportEntry
                key={key}
                {...entry}
                content={content}
                onEdit={onEdit}
                isTaken={!leftOut.includes(key)}
                onTakenChange={(isTaken) => onTakenChange([key], isTaken)}
                startsOpen={!knownIds.has(item.id)}
              />
            ) : null;
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing here yet. Add some, or leave it for later.</p>
      )}
      {canAddItem(content, path) ? (
        <Button size="sm" variant="ghost" onClick={() => onEdit((current) => addItem(current, path))}>
          <Plus aria-hidden="true" />
          Add {noun}
        </Button>
      ) : null}
    </ReviewGroup>
  );
}
