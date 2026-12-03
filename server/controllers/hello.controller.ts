import type { Request, Response } from 'express';
import { sendSuccess } from '../utils/response.util.ts';

export function getHelloWorld(req: Request, res: Response): void {
  if (req.query.format === 'text') {
    res.status(200).type('text/plain').send('Hello World');
    return;
  }

  sendSuccess(res, 200, {
    message: 'Hello World',
    method: req.method,
    endpoint: req.originalUrl,
    timestamp: new Date().toISOString(),
  });
}
