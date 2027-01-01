import { IS_PREMIUM_ON } from '@/config/premium';
import type { PremiumMoment } from '@/lib/premium';

/**
 * Notes that somebody met something premium (docs/planning/PREMIUM-PLAN.md, "What is written down about
 * interest"). It gets there when the page changes, and nobody waits for it or hears of a failure.
 */
export function notePremium(moment: PremiumMoment): void {
  if (!IS_PREMIUM_ON) return;
  void fetch('/api/premium/events', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(moment),
  }).catch(() => undefined);
}
