import os from 'node:os';
import path from 'node:path';
import { env } from './env';

export function assertDisposableDatabase(database: string) {
  const storage = path.relative(os.tmpdir(), path.resolve(env.STORAGE_LOCAL_DIR));
  if (env.NODE_ENV !== 'test' || process.env.SALESDESK_TEST_DB !== database ||
      !/^salesdesk_test_[a-z0-9_]+$/.test(database) || env.DB_NAME !== database ||
      (env.DB_SOCKET && path.resolve(env.DB_SOCKET) !== path.join(path.dirname(path.resolve(env.STORAGE_LOCAL_DIR)), 'mysql.sock')) ||
      env.DB_HOST !== '127.0.0.1' || env.DB_USER !== 'salesdesk_test' ||
      !/^salesdesk-v2-test-[^/]+\/uploads$/.test(storage) || env.STORAGE_DRIVER !== 'local') {
    throw new Error('Refusing database operation. Use the isolated test environment in docs/v2/REVIEW_HANDOFF.md.');
  }
}
