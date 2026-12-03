import 'dotenv/config';
import crypto from 'node:crypto';

const runtimeJwtSecret =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: runtimeJwtSecret,
  JWT_EXPIRES_IN: '1h' as const,
} as const;
