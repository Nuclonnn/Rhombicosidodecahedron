import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { AppError } from './lib/errors';
import { authRouter } from './routes/auth';
import { catalogRouter } from './routes/catalog';
import { customRequestsRouter } from './routes/customRequests';
import { favouritesRouter } from './routes/favourites';
import { ordersRouter } from './routes/orders';
import { reviewsRouter } from './routes/reviews';
import { staffRouter } from './routes/staff';

export interface AppConfig {
  clientOrigin?: string;
}

export function createApp(config: AppConfig = {}) {
  const app = express();
  const clientOrigin = (
    config.clientOrigin ??
    process.env.CLIENT_ORIGIN ??
    'http://localhost:5173'
  ).replace(/\/+$/, '');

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
  app.use('/api', customRequestsRouter);
  app.use('/api', staffRouter);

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

    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Размер файла не должен превышать 20 МБ'
          : 'Не удалось обработать загруженный файл';
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message,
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

    if (process.env.NODE_ENV !== 'test') {
      console.error(err);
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
