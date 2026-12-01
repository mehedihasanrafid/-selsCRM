import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { getPool, executeSql, queryOne } from '../core/database';
import { logger } from '../core/logger';

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  dedupKey?: string;
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<{
  sent: boolean;
  dedupSkipped?: boolean;
  emailId: string;
}> {
  const pool = getPool();

  if (input.dedupKey) {
    const existing = await queryOne<{ id: string }>(
      pool,
      `SELECT id FROM captured_emails WHERE dedup_key = ? LIMIT 1`,
      [input.dedupKey]
    );
    if (existing) {
      return { sent: false, dedupSkipped: true, emailId: existing.id };
    }
  }

  const emailId = `mail-${crypto.randomUUID()}`;
  const res = await executeSql(
    pool,
    `INSERT IGNORE INTO captured_emails (id, recipient_email, subject, body_text, dedup_key)
     VALUES (?, ?, ?, ?, ?)`,
    [emailId, input.to, input.subject, input.text, input.dedupKey ?? null]
  );

  if (res.affectedRows === 0 && input.dedupKey) {
    return { sent: false, dedupSkipped: true, emailId };
  }

  // Attempt best-effort delivery to local Mailpit / SMTP catcher if listening
  if (env.NODE_ENV !== 'test' && env.MAIL_CAPTURE_ONLY !== 'true') {
    try {
      const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: false,
        ignoreTLS: true,
        connectionTimeout: 1500,
      });
      await transporter.sendMail({
        from: env.SMTP_FROM,
        to: input.to,
        subject: input.subject,
        text: input.text,
      });
    } catch (err) {
      logger.debug({ err, to: input.to, subject: input.subject }, 'Local SMTP daemon not reachable; email captured in captured_emails table');
    }
  }

  return { sent: true, emailId };
}
