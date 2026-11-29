import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { env } from '../config/env';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 25,
      queueLimit: 0,
      timezone: 'Z',
      decimalNumbers: false,
      supportBigNumbers: true,
      bigNumberStrings: true,
      multipleStatements: false,
    });
    // MySQL NOW() must use UTC even when the host runs in Bangladesh time.
    pool.on('connection', connection => { connection.query("SET time_zone = '+00:00'"); });
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export type DbExecutor = Pool | PoolConnection;

export async function queryRows<T = any>(
  executor: DbExecutor,
  sql: string,
  params: any[] = []
): Promise<T[]> {
  const [rows] = await executor.query<RowDataPacket[]>(sql, params);
  return rows as unknown as T[];
}

export async function queryOne<T = any>(
  executor: DbExecutor,
  sql: string,
  params: any[] = []
): Promise<T | null> {
  const rows = await queryRows<T>(executor, sql, params);
  return rows[0] ?? null;
}

export async function executeSql(
  executor: DbExecutor,
  sql: string,
  params: any[] = []
): Promise<ResultSetHeader> {
  const [result] = await executor.query<ResultSetHeader>(sql, params);
  return result;
}

/**
 * Runs a callback inside a MySQL InnoDB transaction with automatic retry on transient deadlocks (1213).
 * Never retries user-level optimistic concurrency conflicts (AppError VERSION_CONFLICT).
 */
export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>,
  maxDeadlockRetries = 3
): Promise<T> {
  let attempt = 0;
  while (true) {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err: any) {
      try {
        await conn.rollback();
      } catch {
        // ignore rollback error
      }
      const isDeadlock =
        err?.errno === 1213 ||
        err?.code === 'ER_LOCK_DEADLOCK' ||
        (typeof err?.message === 'string' && err.message.includes('Deadlock found'));
      if (isDeadlock && attempt < maxDeadlockRetries) {
        attempt++;
        await new Promise((r) => setTimeout(r, 25 * attempt));
        continue;
      }
      throw err;
    } finally {
      conn.release();
    }
  }
}
