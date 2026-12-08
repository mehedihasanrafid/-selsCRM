import pino from 'pino';
import { env } from '../config/env';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'req.headers["x-webhook-secret"]',
      'password',
      'passwordHash',
      'currentPassword',
      'newPassword',
      'token',
    ],
    censor: '[REDACTED]',
  },
});
