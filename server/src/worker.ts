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
let currentTick: Promise<void> | undefined;
function startTick() { currentTick = workerTick(); }

async function workerTick() {
  if (!running) return;
  try {
    await processPendingOutboxEvents(50);
    staleScanCounter++;
    if (staleScanCounter % 15 === 1) {
      await runStaleLeadAutomationScan();
    }
  } catch (err) {
    logger.error({ errorType: err instanceof Error ? err.name : 'unknown' }, 'Worker tick error');
  } finally {
    if (running) {
      pollTimer = setTimeout(startTick, 2000);
    }
  }
}

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down SalesDesk CRM background worker gracefully...');
  running = false;
  if (pollTimer) clearTimeout(pollTimer);
  await currentTick;
  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  logger.info(
    { environment: env.NODE_ENV },
    'SalesDesk CRM background worker started'
  );
  startTick();
}
