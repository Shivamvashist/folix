import { readOverview } from '@/server/app-data/app-data';
import { answerAppRead } from '@/server/app-data/app-route';

/** The signed-in person's portfolios. Asked for after they changed something. */
export function GET(): Promise<Response> {
  return answerAppRead(readOverview);
}
