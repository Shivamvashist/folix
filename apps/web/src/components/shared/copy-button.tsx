'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';

type CopyButtonProps = {
  /** What is copied. An address without a site, such as `/shivam`, is copied with it. */
  text: string;
  label: string;
  className?: string;
};

/** Copies a text and says so for a moment. */
export function CopyButton({ text, label, className }: CopyButtonProps) {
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
    <Button variant="ghost" size="sm" className={className} onClick={handleCopy}>
      {state === 'done' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span role="status">{state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy' : label}</span>
    </Button>
  );
}
