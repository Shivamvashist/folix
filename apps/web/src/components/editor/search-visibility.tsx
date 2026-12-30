'use client';

import { useState } from 'react';

import { SettingSwitch } from '@/components/editor/setting-switch';
import { setSearchHiddenAction } from '@/server/portfolio/set-search-hidden.action';

type SearchVisibilityProps = {
  portfolioId: string;
  initialIsSearchHidden: boolean;
};

/**
 * "Hide from search engines". The page stays public either way: this only adds `noindex` and drops the
 * sitemap entry.
 */
export function SearchVisibility({ portfolioId, initialIsSearchHidden }: SearchVisibilityProps) {
  const [isHidden, setIsHidden] = useState(initialIsSearchHidden);
  return (
    <SettingSwitch
      label="Hide from search engines"
      hint={
        isHidden
          ? 'Search engines are asked to leave your page out. Anyone with the link can still open it.'
          : 'Your page can appear in search results once it is published.'
      }
      isOn={isHidden}
      onChange={setIsHidden}
      save={(isSearchHidden) => setSearchHiddenAction({ portfolioId, isSearchHidden })}
    />
  );
}
