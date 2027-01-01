'use client';

import { useEffectEvent, useLayoutEffect, useState } from 'react';

import { EDIT_HASH } from '@/config/routes';
import { useDock } from '@/hooks/use-dock';

/**
 * Whether the page is only looked at or being edited, and the drawer that comes with editing on a phone. It
 * is not in the address of the screen: Next would keep two copies of the same portfolio then. A link can ask
 * for it with a hash, which is no other screen and is taken off at once.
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
  const start = useEffectEvent(() => {
    if (window.location.hash !== EDIT_HASH) return undefined;
    setIsEditing(true);
    // A moment later: React may take this screen off and put it back while it starts, and asks again then.
    return setTimeout(() => {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    });
  });
  useLayoutEffect(() => {
    // What the address asks for is known only here, and has to be there before the first paint.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    const timer = start();
    return () => {
      clearTimeout(timer);
      reset();
    };
  }, []);

  return { isEditing, setIsEditing, dock };
}
