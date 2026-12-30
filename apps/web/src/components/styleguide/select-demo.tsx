'use client';

import { ArrowDownUp } from 'lucide-react';
import { useState } from 'react';

import { Select } from '@/components/ui/select';

const ORDERS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'visits', label: 'Most visits' },
] as const;

/** `Select` with something to choose, for the style guide. */
export function SelectDemo() {
  const [order, setOrder] = useState<(typeof ORDERS)[number]['value']>('newest');
  return (
    <Select
      label="Order"
      icon={ArrowDownUp}
      options={ORDERS}
      value={order}
      onChange={setOrder}
      className="w-44"
    />
  );
}
