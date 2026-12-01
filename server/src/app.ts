import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { env } from './config/env';
import { getPool, queryOne } from './core/database';
import { AppError, sendSuccess } from './core/errors';
import { logger } from './core/logger';
import { requestIdMiddleware } from './middleware/authMiddleware';
import { authRouter } from './modules/auth/authRoutes';
import { usersTeamsRouter } from './modules/users/usersTeamsRoutes';
import { leadsRouter } from './modules/leads/leadsRoutes';
import { contactsCompaniesRouter } from './modules/contacts/contactsCompaniesRoutes';
import { websiteLeadsRouter } from './modules/website-leads/websiteLeadsRoutes';
import { pipelinesDealsRouter } from './modules/deals/pipelinesDealsRoutes';
import { dailyWorkRouter } from './modules/activities/dailyWorkRoutes';
import { attachmentsCustomFieldsNotificationsRouter } from './modules/attachments/attachmentsCustomFieldsNotificationsRoutes';
import { importsExportsRouter } from './modules/imports/importsExportsRoutes';
import { dashboardReportsSearchRouter } from './modules/dashboard/dashboardReportsSearchRoutes';
import { auditTrashAutomationsRouter } from './modules/audit/auditTrashAutomationsRoutes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = new Set([
    env.APP_ORIGIN,
    ...(env.NODE_ENV === 'production' ? [] : [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://localhost:3000',
    'http://127.0.0.1:3000']),
  ]);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: true,
      exposedHeaders: ['X-Request-Id', 'Content-Disposition'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '16mb' }));
  app.use(express.urlencoded({ extended: true, limit: '16mb' }));

  // Liveness & Readiness checks (without secret/config disclosure)
  app.get('/api/v1/health/live', (_req, res) => {
    return sendSuccess(res, {
      status: 'alive',
      service: 'salesdesk-crm-api',
      serverNow: new Date().toISOString(),
      timezone: 'Asia/Dhaka',
    });
  });

  app.get('/api/v1/health/ready', async (_req, res, next) => {
    try {
      await queryOne(getPool(), 'SELECT 1 AS ok');
      return sendSuccess(res, {
        status: 'ready',
        database: 'connected',
        serverNow: new Date().toISOString(),
        timezone: 'Asia/Dhaka',
      });
    } catch (err) {
      next(
        new AppError({
          statusCode: 503,
          code: 'INTERNAL_ERROR',
          message: 'Database readiness check failed.',
        })
      );
    }
  });

  // Serve OpenAPI Specification YAML
  app.get('/api/v1/openapi.yaml', (_req, res) => {
    const yamlPath = path.resolve(__dirname, '../docs/api.openapi.yaml');
    if (fs.existsSync(yamlPath)) {
      res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
      return res.send(fs.readFileSync(yamlPath, 'utf8'));
    }
    return res.status(404).send('OpenAPI specification not found.');
  });

  // Mount all /api/v1 modular routers
  app.use('/api/v1', authRouter);
  app.use('/api/v1', usersTeamsRouter);
  app.use('/api/v1', leadsRouter);
  app.use('/api/v1', contactsCompaniesRouter);
  app.use('/api/v1', websiteLeadsRouter);
  app.use('/api/v1', pipelinesDealsRouter);
  app.use('/api/v1', dailyWorkRouter);
  app.use('/api/v1', attachmentsCustomFieldsNotificationsRouter);
  app.use('/api/v1', importsExportsRouter);
  app.use('/api/v1', dashboardReportsSearchRouter);
  app.use('/api/v1', auditTrashAutomationsRouter);

  // 404 Handler for unknown API routes
  app.use((_req, _res, next) => {
    next(AppError.notFound('API endpoint not found.'));
  });

  // Central Structured Error Handler matching Section 17 contract
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const requestId = req.requestId || 'req-unknown';

    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          fieldErrors: err.fieldErrors,
          details: err.details,
        },
        requestId,
      });
    }

    if (err?.type === 'entity.too.large') {
      return res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds maximum allowed size.',
          fieldErrors: {},
          details: {},
        },
        requestId,
      });
    }

    logger.error({ errorType: err?.name, requestId, path: req.path }, 'Unhandled application error');
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected internal server error occurred.',
        fieldErrors: {},
        details: {},
      },
      requestId,
    });
  });

  return app;
}
