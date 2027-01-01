'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { usePageAddress } from '@/components/address/own-address-context';
import { LivePageActions } from '@/components/editor/live-page-actions';

type LiveAddressProps = {
  slug: string;
  /** A colour runs along the address once after publishing. */
  isJustPublished: boolean;
  /** How the live page stands against the draft. */
  hint: string;
  isBusy: boolean;
  isUnpublishing: boolean;
  onUnpublish: () => void;
};

/** Where the live page is, with the ways to open it, pass it on and take it down. */
export function LiveAddress({ slug, isJustPublished, hint, ...actions }: LiveAddressProps) {
  const shouldReduceMotion = useReducedMotion();
  const address = usePageAddress(slug);
  return (
    <div className="mt-4 space-y-2 border-t border-border pt-4">
      <a
        href={address.href}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex items-center justify-between gap-2 overflow-hidden rounded-xl bg-muted px-3.5 py-2.5 font-mono text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {isJustPublished && !shouldReduceMotion ? (
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 1, opacity: [1, 1, 0] }}
            transition={{ duration: 1.8, delay: 0.35, scaleX: { duration: 0.6, delay: 0.35 } }}
            className="absolute inset-0 origin-left bg-brand-soft"
          />
        ) : null}
        <span className="relative min-w-0 break-all">{address.label}</span>
        <ArrowUpRight aria-hidden="true" className="relative size-4 shrink-0" />
      </a>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <LivePageActions url={address.href} {...actions} />
    </div>
  );
}
