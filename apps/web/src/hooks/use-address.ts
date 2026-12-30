'use client';

import { getSlugIssue, normalizeSlug } from '@folix/schema';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { SlugAvailability } from '@/lib/slug-availability';
import { SLUG_ISSUE_MESSAGES } from '@/lib/slug-messages';

/** The answers to one check, so it can be asked again after the address went live. */
export const getAvailabilityKey = (portfolioId: string) => ['slug-availability', portfolioId] as const;

async function fetchSlugAvailability(slug: string, portfolioId: string): Promise<SlugAvailability> {
  const params = new URLSearchParams({ slug, portfolioId });
  const response = await fetch(`/api/slugs/availability?${params.toString()}`);
  if (!response.ok) throw new Error('Could not check that address.');
  return (await response.json()) as SlugAvailability;
}

export type AddressStatus = { tone: 'good' | 'bad' | 'neutral'; text: string };

export type Address = {
  /** As it is typed. */
  value: string;
  setValue: (value: string) => void;
  /** As it would be saved. */
  slug: string;
  /** Checked, and free or already theirs. */
  isFree: boolean;
  isTaken: boolean;
  /** Cannot be used as it is: badly formed, or somebody else's. */
  isWrong: boolean;
  isChecking: boolean;
  status: AddressStatus | null;
};

/** The address of a portfolio while it is being typed, checked as soon as typing pauses. */
export function useAddress({ portfolioId, initial }: { portfolioId: string; initial: string }): Address {
  const [value, setValue] = useState(initial);
  const slug = normalizeSlug(value);
  const issue = slug === '' ? null : getSlugIssue(slug);
  const settled = useDebouncedValue(slug, 350);
  const { data, isFetching } = useQuery({
    queryKey: [...getAvailabilityKey(portfolioId), settled],
    queryFn: () => fetchSlugAvailability(settled, portfolioId),
    enabled: settled !== '' && getSlugIssue(settled) === null,
    staleTime: 10_000,
  });

  const isChecking = slug !== '' && !issue && (slug !== settled || isFetching);
  const check = !issue && data?.slug === slug ? data : null;
  const isTaken = check?.status === 'taken' || check?.status === 'held';
  const isWrong = issue !== null || isTaken || check?.status === 'invalid';

  function getStatus(): AddressStatus | null {
    if (issue) return { tone: 'bad', text: SLUG_ISSUE_MESSAGES[issue] };
    if (slug === '') return { tone: 'neutral', text: 'Choose an address for your portfolio.' };
    if (isChecking) return { tone: 'neutral', text: 'Checking...' };
    return check ? { tone: isWrong ? 'bad' : 'good', text: check.message } : null;
  }

  return {
    value,
    setValue,
    slug,
    isFree: check !== null && !isWrong && !isChecking,
    isTaken,
    isWrong,
    isChecking,
    status: getStatus(),
  };
}
