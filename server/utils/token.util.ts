import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import type { TokenPayload } from '../models/user.model.ts';

export interface VerifiedTokenResult extends TokenPayload {
  iat?: number;
  exp?: number;
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAccessToken(token: string): VerifiedTokenResult {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  });

  if (typeof decoded === 'string' || !decoded) {
    throw new Error('Invalid token payload format');
  }

  return decoded as VerifiedTokenResult;
}
