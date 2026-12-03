import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken, type VerifiedTokenResult } from '../utils/token.util.ts';
import { sendError } from '../utils/response.util.ts';

export interface AuthenticatedRequest extends Request {
  auth?: VerifiedTokenResult;
}

export function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || typeof authHeader !== 'string') {
    sendError(res, 401, 'Unauthorized: Missing Authorization header');
    return;
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
    sendError(res, 401, 'Unauthorized: Expected Bearer token format');
    return;
  }

  try {
    const verified = verifyAccessToken(parts[1]);
    req.auth = verified;
    next();
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Invalid or expired token';
    sendError(res, 401, 'Unauthorized: Token verification failed', reason);
  }
}
