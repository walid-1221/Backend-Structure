import type { NextFunction, Request, Response } from 'express';
import { sendError } from '../utils/response.util.ts';

export function apiNotFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, `API route not found: ${req.method} ${req.originalUrl}`);
}

export function apiErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, 400, 'Invalid JSON payload in request body');
    return;
  }

  const message =
    err instanceof Error ? err.message : 'An unexpected server error occurred';
  sendError(res, 500, 'Internal Server Error', message);
}
