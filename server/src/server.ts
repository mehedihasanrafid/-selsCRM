import { createApp } from './app';
import { env } from './config/env';
import { closePool, queryOne, getPool } from './core/database';
import { logger } from './core/logger';
import { runMigrations } from './core/migrate';
import { processPendingOutboxEvents } from './jobs/outboxAndWorkerProcessor';

async function bootstrap() {
  if (process.env.AUTO_MIGRATE_AND_SEED === 'true') {
    await runMigrations();

  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, timezone: env.TIMEZONE },
      `SalesDesk CRM API listening on http://localhost:${env.PORT}/api/v1`
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Gracefully shutting down SalesDesk CRM API server...');
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  bootstrap().catch((err) => {
    console.error('Failed to start SalesDesk CRM API server:', err);
    process.exit(1);
  });
}
