'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';

type CopyButtonProps = {
  /** What is copied. An address without a site, such as `/shivam`, is copied with it. */
  text: string;
  label: string;
  /** Only the icon, where the words around it say what is copied. */
  isIconOnly?: boolean;
  className?: string;
};

/** Copies a text and says so for a moment. */
export function CopyButton({ text, label, isIconOnly = false, className }: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 2400);
    return () => clearTimeout(timer);
  }, [state]);

  function handleCopy() {
    const value = text.startsWith('/') ? new URL(text, window.location.origin).href : text;
    navigator.clipboard.writeText(value).then(
      () => setState('done'),
      () => setState('failed'),
    );
  }

  return (
    <Button
      variant="ghost"
      size={isIconOnly ? 'icon' : 'sm'}
      title={isIconOnly ? label : undefined}
      className={className}
      onClick={handleCopy}
    >
      {state === 'done' ? (
        <Check aria-hidden="true" className="animate-in duration-300 zoom-in-50 motion-reduce:animate-none" />
      ) : (
        <Copy aria-hidden="true" />
      )}
      <span aria-live="polite" className={isIconOnly ? 'sr-only' : undefined}>
        {state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : label}
      </span>
    </Button>
  );
}
