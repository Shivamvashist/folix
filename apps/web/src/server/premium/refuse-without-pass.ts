import 'server-only';

import { IS_PREMIUM_ON } from '@/config/premium';
import { fail } from '@/lib/action-result';

/** The answer to somebody without a pass. It speaks of passes only while there is a way to one. */
export const refuseWithoutPass = (message: string) =>
  IS_PREMIUM_ON ? fail('premiumNeeded', message) : fail('forbidden', 'This is coming soon.');
