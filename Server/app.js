import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import userRouter from './routes/user.routes.js';
import companyRouter from './routes/company.routes.js';
import jobRouter from './routes/job.routes.js';
import applicationRouter from './routes/application.routes.js';
import { media } from './services/media.js';
import { errorHandler, HttpError } from './utils/http.js';

export function createApp(config, overrides = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.locals.config = config;
  app.locals.media = overrides.media || media;
  app.use(helmet());
  app.use(cors({ origin: config.origins, credentials: true }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      !config.origins.includes(req.get('origin'))
    )
      return next(new HttpError(403, 'Request origin is not allowed'));
    next();
  });
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));
  app.use(cookieParser());
  const limiter = (limit, windowMs) =>
    rateLimit({
      windowMs,
      limit,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests. Please try again later.' },
    });
  app.use('/api/', limiter(300, 60000));
  const authLimit = limiter(20, 15 * 60000);
  app.use('/api/v1/user/login', authLimit);
  for (const path of ['register', 'verify', 'resend', 'forgot-password', 'reset-password'])
    app.use(`/api/v1/user/${path}`, limiter(20, 15 * 60000));
  const uploadLimit = limiter(20, 15 * 60000);
  app.use('/api/v1/user/profile/update', uploadLimit);
  app.use('/api/v1/user/photo', uploadLimit);
  app.use('/api/v1/company/update', uploadLimit);
  app.get('/', (_req, res) => res.json({ success: true, message: 'Job Portal API' }));
  app.get('/health/ready', (_req, res) =>
    res
      .status(mongoose.connection.readyState === 1 ? 200 : 503)
      .json({ ready: mongoose.connection.readyState === 1 }),
  );
  app.use('/api/v1/user', userRouter);
  app.use('/api/v1/company', companyRouter);
  app.use('/api/v1/job', jobRouter);
  app.use('/api/v1/application', applicationRouter);
  app.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found')));
  app.use(errorHandler);
  return app;
}
