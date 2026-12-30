'use client';

import { useEffectEvent, useLayoutEffect, useState } from 'react';

import { useDock } from '@/hooks/use-dock';

/**
 * Whether the page is only looked at or being edited, and the drawer that comes with editing on a phone. It
 * is not in the address of the screen: Next would keep two copies of the same portfolio then.
 */
export function useEditorMode({ isEditingFirst }: { isEditingFirst: boolean }) {
  const [isEditing, setMode] = useState(isEditingFirst);
  const dock = useDock();

  function setIsEditing(next: boolean) {
    setMode(next);
    dock.setSnap(next ? 'half' : 'closed');
  }

  // Next keeps this screen after it is left. Coming back starts with a look at the page again.
  const reset = useEffectEvent(() => setIsEditing(isEditingFirst));
  useLayoutEffect(() => () => reset(), []);

  return { isEditing, setIsEditing, dock };
}
