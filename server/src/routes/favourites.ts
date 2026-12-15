import { Router } from 'express';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth';

function parseProductId(raw: string): bigint {
  if (!/^\d+$/.test(raw)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Некорректный идентификатор модели');
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Некорректный идентификатор модели');
  }
  return BigInt(num);
}

export const favouritesRouter = Router();

favouritesRouter.get('/favourites', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const rows = await prisma.favourite.findMany({
      where: { userId: BigInt(req.auth!.userId) },
      orderBy: { createdAt: 'desc' },
      select: { productId: true },
    });

    res.json({
      productIds: rows.map((row) => toId(row.productId)),
    });
  } catch (err) {
    next(err);
  }
});

favouritesRouter.post(
  '/favourites/:productId',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const productId = parseProductId(String(req.params.productId));
      const userId = BigInt(req.auth!.userId);

      const product = await prisma.product.findFirst({
        where: { id: productId, isActive: true },
        select: { id: true },
      });

      if (!product) {
        throw new AppError(404, 'NOT_FOUND', 'Модель не найдена');
      }

      await prisma.favourite.upsert({
        where: { userId_productId: { userId, productId } },
        create: { userId, productId },
        update: {},
      });

      res.status(201).json({ productId: toId(productId) });
    } catch (err) {
      next(err);
    }
  },
);

favouritesRouter.delete(
  '/favourites/:productId',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const productId = parseProductId(String(req.params.productId));
      const userId = BigInt(req.auth!.userId);

      await prisma.favourite.deleteMany({
        where: { userId, productId },
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);
