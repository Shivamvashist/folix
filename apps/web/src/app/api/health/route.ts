import { pingDatabase } from '@folix/db';
import { connection } from 'next/server';

import { db } from '@/server/db';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Anyone can ask, so the database is asked once in this time however many do. */
const KEEP_MS = 10_000;
let last: { at: number; isUp: Promise<boolean> } | null = null;

async function checkDatabase(): Promise<boolean> {
  try {
    await pingDatabase(db);
    return true;
  } catch (error) {
    console.error('[health] database check failed', error);
    return false;
  }
}

/** Liveness and database check for uptime monitoring. Reveals nothing beyond up or down. */
export async function GET(): Promise<Response> {
  await connection();
  if (!last || Date.now() - last.at > KEEP_MS) last = { at: Date.now(), isUp: checkDatabase() };
  const isUp = await last.isUp;
  return Response.json(
    { status: isUp ? 'ok' : 'unavailable' },
    { status: isUp ? 200 : 503, headers: NO_STORE },
  );
}
