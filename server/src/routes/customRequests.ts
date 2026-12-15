import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { type AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';

export const ALLOWED_MODEL_EXTENSIONS = new Set(['.stl', '.obj', '.3mf', '.zip']);
export const MAX_MODEL_FILE_BYTES = 20 * 1024 * 1024;
const SAFE_UPLOAD_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(stl|obj|3mf|zip)$/i;

export function getUploadsDir(): string {
  const dir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, getUploadsDir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const uploadModel = multer({
  storage,
  limits: {
    fileSize: MAX_MODEL_FILE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MODEL_EXTENSIONS.has(ext)) {
      cb(
        new AppError(
          400,
          'VALIDATION_ERROR',
          'Допустимы только файлы форматов .stl, .obj, .3mf или .zip',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const createCustomRequestSchema = z.object({
  workType: z.enum(['print', 'model'], {
    errorMap: () => ({ message: 'Выберите тип услуги: печать или моделирование' }),
  }),
  description: z
    .string()
    .trim()
    .min(5, 'Опишите пожелания подробнее (минимум 5 символов)')
    .max(2000, 'Описание слишком длинное (максимум 2000 символов)'),
  contactEmail: z.string().trim().email('Укажите корректную почту'),
  externalLink: z
    .string()
    .trim()
    .max(1000, 'Ссылка слишком длинная')
    .optional()
    .nullable(),
});

function serializeCustomRequest(row: {
  id: bigint;
  contactEmail: string;
  workType: string;
  description: string;
  fileUrl: string | null;
  externalLink: string | null;
  status: string;
  quotedPriceRub: number | null;
  staffNote: string | null;
  createdAt: Date;
}) {
  return {
    id: toId(row.id),
    contactEmail: row.contactEmail,
    workType: row.workType,
    description: row.description,
    fileUrl: row.fileUrl,
    externalLink: row.externalLink,
    status: row.status,
    quotedPriceRub: row.quotedPriceRub,
    staffNote: row.staffNote,
    createdAt: row.createdAt,
  };
}

export const customRequestsRouter = Router();

customRequestsRouter.post(
  '/custom-requests',
  optionalAuth,
  uploadModel.single('file'),
  async (req: AuthenticatedRequest, res, next) => {
    const uploadedPath = req.file?.path;
    try {
      const parsed = createCustomRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message ?? 'Некорректные данные заявки',
        );
      }

      const rawLink = parsed.data.externalLink?.trim() || null;
      if (rawLink && !isSafeHttpUrl(rawLink)) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Ссылка должна начинаться с http:// или https://',
        );
      }

      if (req.file && req.file.size === 0) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Загруженный файл пуст');
      }

      const fileUrl = req.file ? `/api/uploads/${req.file.filename}` : null;
      if (!fileUrl && !rawLink) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Прикрепите файл модели или укажите ссылку на файл',
        );
      }

      const created = await prisma.customRequest.create({
        data: {
          userId: req.auth ? BigInt(req.auth.userId) : null,
          contactEmail: parsed.data.contactEmail.toLowerCase(),
          workType: parsed.data.workType,
          description: parsed.data.description,
          fileUrl,
          externalLink: rawLink,
          status: 'new',
        },
      });

      res.status(201).json({ request: serializeCustomRequest(created) });
    } catch (err) {
      if (uploadedPath) {
        await fs.promises.unlink(uploadedPath).catch(() => {});
      }
      next(err);
    }
  },
);

customRequestsRouter.get(
  '/custom-requests/my',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const rows = await prisma.customRequest.findMany({
        where: { userId: BigInt(req.auth!.userId) },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });

      res.json({ requests: rows.map(serializeCustomRequest) });
    } catch (err) {
      next(err);
    }
  },
);

customRequestsRouter.get(
  '/uploads/:filename',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const filename = req.params.filename;
      if (!SAFE_UPLOAD_NAME.test(filename)) {
        throw new AppError(404, 'NOT_FOUND', 'Файл не найден');
      }

      const fileUrl = `/api/uploads/${filename}`;
      const isStaff = req.auth!.role === 'manager' || req.auth!.role === 'admin';
      if (!isStaff) {
        const ownerRecord = await prisma.customRequest.findFirst({
          where: {
            fileUrl,
            userId: BigInt(req.auth!.userId),
          },
          select: { id: true },
        });
        if (!ownerRecord) {
          throw new AppError(403, 'FORBIDDEN', 'Нет доступа к файлу этой заявки');
        }
      }

      const uploadsDir = getUploadsDir();
      const fullPath = path.resolve(uploadsDir, filename);
      if (!fullPath.startsWith(`${uploadsDir}${path.sep}`) || !fs.existsSync(fullPath)) {
        throw new AppError(404, 'NOT_FOUND', 'Файл не найден');
      }

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.sendFile(fullPath, (err) => {
        if (err && !res.headersSent) {
          next(new AppError(404, 'NOT_FOUND', 'Файл не найден'));
        }
      });
    } catch (err) {
      next(err);
    }
  },
);
