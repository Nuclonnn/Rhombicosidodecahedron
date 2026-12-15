import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { AppError } from './lib/errors';
import { authRouter } from './routes/auth';
import { catalogRouter } from './routes/catalog';
import { favouritesRouter } from './routes/favourites';
import { ordersRouter } from './routes/orders';
import { reviewsRouter } from './routes/reviews';

export interface AppConfig {
  clientOrigin?: string;
}

export function createApp(config: AppConfig = {}) {
  const app = express();
  const clientOrigin = config.clientOrigin ?? process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

  app.use(
    cors({
      origin: clientOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', catalogRouter);
  app.use('/api', authRouter);
  app.use('/api', favouritesRouter);
  app.use('/api', reviewsRouter);
  app.use('/api', ordersRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Маршрут не найден',
      },
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.status).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
      return;
    }

    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Некорректный JSON в теле запроса',
        },
      });
      return;
    }

    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Внутренняя ошибка сервера',
      },
    });
  });

  return app;
}
