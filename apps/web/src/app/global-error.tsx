'use client';

import '@/app/globals.css';

import { useEffect } from 'react';

import { Button } from '@/components/ui/button';

type GlobalErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

/** The last resort: an error in the root layout itself, which this page has to stand in for. */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error('[layout error]', error.digest ?? error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col items-center justify-center bg-background px-5 text-center text-foreground">
        <title>Something went wrong</title>
        <h1 className="text-title font-semibold">That did not work.</h1>
        <p className="mt-4 max-w-md text-lead text-muted-foreground">
          Your saved work is safe. Try again, and if it keeps happening, come back in a few minutes.
        </p>
        <Button className="mt-8" onClick={retry}>
          Try again
        </Button>
      </body>
    </html>
  );
}
