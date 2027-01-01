import { answerAppRead } from '@/server/app-data/app-route';
import { readMessage } from '@/server/engagement/messages-data';

/** One message, for a link to one that is older than the list on screen. Someone else's is a 404 too. */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/app/messages/[messageId]'>,
): Promise<Response> {
  const { messageId } = await params;
  return answerAppRead((user) => readMessage(user.id, messageId));
}
