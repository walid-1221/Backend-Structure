import type { Response } from 'express';

export function sendSuccess<T extends Record<string, unknown>>(
  res: Response,
  statusCode: number,
  payload: T
): Response {
  return res.status(statusCode).json({
    success: true,
    ...payload,
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  details?: string
): Response {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}
