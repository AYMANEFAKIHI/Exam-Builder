// Vercel entry point: the whole Express API runs as one function (see vercel.json)
import type { IncomingMessage, ServerResponse } from 'http';
import app from '../server/src/app';
import { initDatabase } from '../server/src/database/init';

let ready: Promise<void> | undefined;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await (ready ??= initDatabase());
  } catch {
    ready = undefined; // retry on the next request
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ success: false, error: 'Database unavailable' }));
  }
  return (app as any)(req, res);
}
