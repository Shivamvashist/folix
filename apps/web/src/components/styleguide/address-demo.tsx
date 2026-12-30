'use client';

import { useState } from 'react';

import { AddressField, AddressIdeas, AddressMessage } from '@/components/editor/address-field';
import { Label } from '@/components/ui/label';
import type { Address } from '@/hooks/use-address';
import { suggestOtherSlugs } from '@/lib/slug-messages';

const TAKEN = 'shivam';

/** The address field, with one address that is taken. Nothing is asked of the server. */
export function AddressDemo() {
  const [value, setValue] = useState(TAKEN);
  const isTaken = value === TAKEN;
  const address: Address = {
    value,
    setValue,
    slug: value,
    isFree: !isTaken && value !== '',
    isTaken,
    isWrong: isTaken,
    isChecking: false,
    status: isTaken
      ? { tone: 'bad', text: 'That address is taken. Try another.' }
      : { tone: 'good', text: 'Available' },
  };

  return (
    <div className="max-w-sm space-y-2">
      <Label htmlFor="sg-address">Address</Label>
      <AddressField id="sg-address" address={address} statusId="sg-address-status" />
      <AddressMessage id="sg-address-status" status={address.status} />
      {isTaken ? <AddressIdeas ideas={suggestOtherSlugs(value)} onPick={setValue} /> : null}
    </div>
  );
}
