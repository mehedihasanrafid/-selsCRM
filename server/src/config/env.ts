import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4001),
  APP_ORIGIN: z.string().default('http://localhost:5173'),
  TIMEZONE: z.string().default('Asia/Dhaka'),
  CURRENCY: z.string().default('BDT'),

  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().positive().default(3307),
  DB_NAME: z.string().default('salesdesk_crm'),
  DB_USER: z.string().default('root'),
  DB_PASSWORD: z.string().default(''),

  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().int().positive().default(6380),
  REDIS_URL: z.string().default('redis://127.0.0.1:6380'),

  SESSION_COOKIE_NAME: z.string().default('salesdesk_sid'),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(24),
  CSRF_HEADER_NAME: z.string().default('x-csrf-token'),

  STORAGE_DRIVER: z.enum(['local']).default('local'),
  STORAGE_LOCAL_DIR: z.string().default('./storage/uploads'),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),

  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: z.enum(['true','false']).default('false').transform(value => value === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().default('SalesDesk CRM <no-reply@salesdesk.local>'),

  WEBSITE_LEAD_WEBHOOK_SECRET: z
    .string()
    .default('whsec_local_dev_salesdesk_website_capture_2026'),
  WEBSITE_LEAD_DEFAULT_TEAM_ID: z.string().default('team-alpha'),
});

export const env = envSchema.parse(process.env);

if (env.NODE_ENV === 'production') {
  if (!env.DB_PASSWORD || env.DB_USER === 'root') throw new Error('Production requires restricted database credentials.');
  if (!env.APP_ORIGIN.startsWith('https://')) throw new Error('Production APP_ORIGIN must use HTTPS.');
  if (env.WEBSITE_LEAD_WEBHOOK_SECRET.startsWith('whsec_local_dev_')) throw new Error('Set a private production website webhook secret.');
}
