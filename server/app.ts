import express, { type Express } from 'express';
import { RequestLogModel } from './models/requestLog.model.ts';
import { apiRouter } from './routes/api.routes.ts';
import {
  apiErrorHandler,
  apiNotFoundHandler,
} from './middlewares/error.middleware.ts';

export function registerBackendApi(app: Express): void {
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', (req, res, next) => {
    const startedAt = performance.now();
    res.on('finish', () => {
      if (req.path === '/structure' || req.path === '/structure/file') {
        return;
      }
      RequestLogModel.record({
        method: req.method,
        path: `/api${req.path}`,
        statusCode: res.statusCode,
        durationMs: Number((performance.now() - startedAt).toFixed(1)),
        authenticated: Boolean(req.headers.authorization),
      });
    });
    next();
  });

  app.use('/api', apiRouter);
  app.use('/api', apiNotFoundHandler);
  app.use('/api', apiErrorHandler);
}
