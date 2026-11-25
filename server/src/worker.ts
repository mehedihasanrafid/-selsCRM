import { env } from './config/env';
import { closePool } from './core/database';
import { logger } from './core/logger';
import {
  processPendingOutboxEvents,
  runStaleLeadAutomationScan,
} from './jobs/outboxAndWorkerProcessor';

let running = true;
let pollTimer: NodeJS.Timeout | null = null;
let staleScanCounter = 0;

async function workerTick() {
  if (!running) return;
  try {
    await processPendingOutboxEvents(50);
    staleScanCounter++;
    if (staleScanCounter % 15 === 1) {
      await runStaleLeadAutomationScan();
    }
  } catch (err) {
    logger.error({ err }, 'Worker tick error');
  } finally {
    if (running) {
      pollTimer = setTimeout(workerTick, 2000);
    }
  }
}

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down SalesDesk CRM background worker gracefully...');
  running = false;
  if (pollTimer) clearTimeout(pollTimer);
  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  logger.info(
    { dbHost: env.DB_HOST, dbPort: env.DB_PORT, redisUrl: env.REDIS_URL },
    'SalesDesk CRM background worker started'
  );
  workerTick();
}
