import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { getPool, executeSql, queryOne } from '../core/database';

export interface SendEmailInput { to: string; subject: string; text: string; dedupKey?: string }
/** Capture is a test transport. Outside tests, provider acceptance is required before recording success. */
export async function sendTransactionalEmail(input: SendEmailInput): Promise<{sent: boolean; dedupSkipped?: boolean; emailId: string}> {
  const conn = await getPool().getConnection();
  const lockName = `mail_${crypto.createHash('sha256').update(input.dedupKey || crypto.randomUUID()).digest('hex')}`.slice(0,64);
  let acquired = false;
  try {
    const lock = await queryOne<any>(conn, 'SELECT GET_LOCK(?, 5) AS acquired', [lockName]);
    acquired = Boolean(Number(lock?.acquired));
    if (!acquired) throw new Error('Email delivery is busy. Retry this job.');
    if (input.dedupKey) {
      const existing = await queryOne<{id: string}>(conn, 'SELECT id FROM captured_emails WHERE dedup_key = ? LIMIT 1', [input.dedupKey]);
      if (existing) return {sent: false, dedupSkipped: true, emailId: existing.id};
    }
    if (env.NODE_ENV !== 'test') {
      const transport = nodemailer.createTransport({
        host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE,
        auth: env.SMTP_USER ? {user:env.SMTP_USER,pass:env.SMTP_PASSWORD} : undefined,
        connectionTimeout: 5000,
      });
      const accepted = await transport.sendMail({from:env.SMTP_FROM,to:input.to,subject:input.subject,text:input.text});
      if (!accepted.accepted?.length) throw new Error('SMTP did not accept the reminder recipient.');
    }
    const emailId = `mail-${crypto.randomUUID()}`;
    await executeSql(conn, 'INSERT INTO captured_emails (id, recipient_email, subject, body_text, dedup_key) VALUES (?, ?, ?, ?, ?)', [emailId,input.to,input.subject,input.text,input.dedupKey??null]);
    return {sent:true,emailId};
  } finally {
    if (acquired) await conn.query('DO RELEASE_LOCK(?)',[lockName]);
    conn.release();
  }
}
