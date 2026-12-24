'use client';

import type { PortfolioContent } from '@folix/schema';
import { ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { useId, useState } from 'react';

import { type EditImport, ImportField, type ImportFieldSpec } from '@/components/intake/import/import-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

type ImportEntryProps = {
  title: string;
  /** What is inside, in a few words, so most entries never need opening. */
  detail: string;
  /** Two fields share a row on wide screens; long ones take the whole width. */
  fields: readonly ImportFieldSpec[];
  isTaken: boolean;
  onTakenChange: (isTaken: boolean) => void;
  content: PortfolioContent;
  onEdit: EditImport;
  /** Opens at once, for an entry that was just added. */
  startsOpen?: boolean;
};

const WIDE_KINDS: ReadonlySet<ImportFieldSpec['kind']> = new Set(['long', 'points', 'items']);

/**
 * One thing that can come along to the new page. Ticked, it comes. Unticked, a pen line goes
 * through it and it stays where it is, ready to be ticked again. Opening it shows every field.
 */
export function ImportEntry({
  title,
  detail,
  fields,
  isTaken,
  onTakenChange,
  content,
  onEdit,
  startsOpen = false,
}: ImportEntryProps) {
  const [isOpen, setIsOpen] = useState(startsOpen);
  const panelId = useId();

  return (
    <li
      className={cn(
        'rounded-2xl border transition-colors duration-300',
        isTaken ? 'border-border bg-muted/50' : 'border-dashed border-input bg-transparent',
      )}
    >
      <div className="flex items-center gap-1 pr-2">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 py-3.5 pl-4">
          <Checkbox checked={isTaken} onChange={(event) => onTakenChange(event.target.checked)} />
          <span className={cn('min-w-0 transition-opacity duration-300', !isTaken && 'opacity-60')}>
            <span className="block font-medium wrap-anywhere">
              <span className="strike-line" data-struck={isTaken ? undefined : ''}>
                {title}
              </span>
            </span>
            {detail ? (
              <span className="mt-0.5 block truncate text-sm text-muted-foreground">{detail}</span>
            ) : null}
          </span>
        </label>
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={`${isOpen ? 'Close' : 'Edit'} ${title}`}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? 'Close' : 'Edit'}
          <ChevronDown
            aria-hidden="true"
            className={cn('transition-transform duration-300', isOpen && 'rotate-180')}
          />
        </Button>
      </div>
      <div id={panelId} hidden={!isOpen}>
        {isOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="grid gap-4 px-4 pt-1 pb-5 sm:grid-cols-2"
          >
            {fields.map((field) => (
              <div key={field.path} className={cn('min-w-0', WIDE_KINDS.has(field.kind) && 'sm:col-span-2')}>
                <ImportField {...field} content={content} onEdit={onEdit} />
              </div>
            ))}
          </motion.div>
        ) : null}
      </div>
    </li>
  );
}
