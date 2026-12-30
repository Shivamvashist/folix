'use client';

import { useEffect, useEffectEvent, useState } from 'react';

type UseFileDropOptions = {
  onFile: (file: File) => void;
  /** Files are still caught, so a browser does not open them in place of the page, but not used. */
  isOff?: boolean;
};

const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

/** Takes a file dropped anywhere on the page. Returns whether one is being held over it. */
export function useFileDrop({ onFile, isOff = false }: UseFileDropOptions): boolean {
  const [isOver, setIsOver] = useState(false);

  const handleOver = useEffectEvent((event: DragEvent) => {
    if (!hasFile(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = isOff ? 'none' : 'copy';
    setIsOver(!isOff);
  });
  const handleLeave = useEffectEvent((event: DragEvent) => {
    // Between two elements of the page there is always a next one. Only outside it there is none.
    if (event.relatedTarget === null) setIsOver(false);
  });
  const handleDrop = useEffectEvent((event: DragEvent) => {
    if (!hasFile(event)) return;
    event.preventDefault();
    setIsOver(false);
    const file = event.dataTransfer?.files[0];
    if (file && !isOff) onFile(file);
  });

  useEffect(() => {
    const over = (event: DragEvent) => handleOver(event);
    const leave = (event: DragEvent) => handleLeave(event);
    const drop = (event: DragEvent) => handleDrop(event);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, []);

  return isOver && !isOff;
}
