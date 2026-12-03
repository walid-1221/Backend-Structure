import type { Request, Response } from 'express';
import { env } from '../config/env.ts';
import { UserModel } from '../models/user.model.ts';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.ts';
import { signAccessToken } from '../utils/token.util.ts';
import { sendError, sendSuccess } from '../utils/response.util.ts';

export function generateJwtToken(req: Request, res: Response): void {
  const rawUsername = req.query.username;
  if (rawUsername !== undefined && typeof rawUsername !== 'string') {
    sendError(res, 400, 'Invalid username query parameter');
    return;
  }

  if (rawUsername && !/^[a-zA-Z0-9_-]{2,32}$/.test(rawUsername)) {
    sendError(
      res,
      400,
      'Username must be 2–32 characters using letters, numbers, underscores, or hyphens'
    );
    return;
  }

  const payload = UserModel.buildTokenPayload(rawUsername);
  const token = signAccessToken(payload);

  sendSuccess(res, 200, {
    message: 'JSON Web Token generated successfully',
    token,
    tokenType: 'Bearer',
    expiresIn: env.JWT_EXPIRES_IN,
    payload,
  });
}

export function getProtectedProfile(req: AuthenticatedRequest, res: Response): void {
  if (!req.auth) {
    sendError(res, 401, 'Unauthorized');
    return;
  }

  sendSuccess(res, 200, {
    message: 'Access granted by JWT auth middleware',
    authenticatedUser: {
      sub: req.auth.sub,
      username: req.auth.username,
      role: req.auth.role,
      assignment: req.auth.assignment,
      issuedAt: req.auth.iat ? new Date(req.auth.iat * 1000).toISOString() : null,
      expiresAt: req.auth.exp ? new Date(req.auth.exp * 1000).toISOString() : null,
    },
  });
}
