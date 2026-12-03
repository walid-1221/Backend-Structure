import type { Request, Response } from 'express';
import { sendError, sendSuccess } from '../utils/response.util.ts';

function sanitizeBodyPreview(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {};
  }

  const safeEntries: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    safeEntries[key] = value;
  }
  return safeEntries;
}

export function createPostBody(req: Request, res: Response): void {
  if (
    req.body !== undefined &&
    (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body))
  ) {
    sendError(res, 400, 'Request body must be a JSON object');
    return;
  }

  if (req.query.format === 'text') {
    res.status(200).type('text/plain').send('I am post body');
    return;
  }

  const receivedBody = sanitizeBodyPreview(req.body);

  sendSuccess(res, 200, {
    message: 'I am post body',
    method: req.method,
    endpoint: req.originalUrl,
    receivedBody,
    timestamp: new Date().toISOString(),
  });
}
