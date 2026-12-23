'use client';

import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { setSearchHiddenAction } from '@/server/portfolio/set-search-hidden.action';

type SearchVisibilityProps = {
  portfolioId: string;
  initialIsSearchHidden: boolean;
};

class SettingFailure extends Error {}

/**
 * "Hide from search engines". The switch moves at once; if the save fails it moves back and
 * says why. The page stays public either way: this only adds `noindex` and drops the sitemap entry.
 */
export function SearchVisibility({ portfolioId, initialIsSearchHidden }: SearchVisibilityProps) {
  const hintId = useId();
  const [isHidden, setIsHidden] = useState(initialIsSearchHidden);

  const save = useMutation({
    mutationFn: async (next: boolean) => {
      const result = await setSearchHiddenAction({ portfolioId, isSearchHidden: next });
      if (!result.ok) throw new SettingFailure(result.error.message);
    },
    retry: (failureCount, error) => !(error instanceof SettingFailure) && failureCount < 1,
    onMutate: (next) => setIsHidden(next),
    onError: (_error, next) => setIsHidden(!next),
  });

  return (
    <div className="mt-4 border-t border-border pt-4">
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        Hide from search engines
        <input
          type="checkbox"
          className="size-5 accent-foreground"
          checked={isHidden}
          disabled={save.isPending}
          aria-describedby={hintId}
          onChange={(event) => save.mutate(event.target.checked)}
        />
      </label>
      <p id={hintId} className="mt-1.5 text-sm text-muted-foreground">
        {isHidden
          ? 'Search engines are asked to leave your page out. Anyone with the link can still open it.'
          : 'Your page can appear in search results once it is published.'}
      </p>
      {save.isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {save.error instanceof SettingFailure
            ? save.error.message
            : 'That setting did not save. Check your connection and try again.'}
        </p>
      ) : null}
    </div>
  );
}
