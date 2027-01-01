import { readPulse } from '@/server/app-data/app-data';
import { answerAppRead } from '@/server/app-data/app-route';

/** Visits, unread messages and the newest ones. Asked for now and then while the app is open. */
export function GET(): Promise<Response> {
  return answerAppRead(readPulse);
}
