import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth';

interface ProductReviewRow {
  id: bigint;
  author_name: string;
  rating: number;
  comment: string;
  created_at: Date;
  verified_purchase: boolean;
}

const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'Оценка от 1 до 5').max(5, 'Оценка от 1 до 5'),
  comment: z.string().trim().min(3, 'Напишите короткий отзыв (от 3 символов)').max(1500),
});

export const reviewsRouter = Router();

reviewsRouter.get('/products/:slug/reviews', async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, isActive: true },
      select: { id: true },
    });

    if (!product) {
      throw new AppError(404, 'NOT_FOUND', 'Модель не найдена');
    }

    const rows = await prisma.$queryRaw<ProductReviewRow[]>`
      SELECT id, author_name, rating, comment, created_at, verified_purchase
      FROM v_product_reviews
      WHERE product_id = ${product.id}
      ORDER BY created_at DESC, id DESC
    `;

    res.json({
      reviews: rows.map((row) => ({
        id: toId(row.id),
        authorName: row.author_name,
        rating: row.rating,
        comment: row.comment,
        verifiedPurchase: row.verified_purchase,
        createdAt: row.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post(
  '/products/:slug/reviews',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = createReviewSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message ?? 'Некорректные данные отзыва',
        );
      }

      const product = await prisma.product.findFirst({
        where: { slug: String(req.params.slug), isActive: true },
        select: { id: true },
      });

      if (!product) {
        throw new AppError(404, 'NOT_FOUND', 'Модель не найдена');
      }

      const userId = BigInt(req.auth!.userId);

      let createdId: bigint;
      try {
        const created = await prisma.review.create({
          data: {
            productId: product.id,
            userId,
            rating: parsed.data.rating,
            comment: parsed.data.comment,
          },
          select: { id: true },
        });
        createdId = created.id;
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppError(409, 'CONFLICT', 'Вы уже оставили отзыв на эту модель');
        }
        throw err;
      }

      const [review] = await prisma.$queryRaw<ProductReviewRow[]>`
        SELECT id, author_name, rating, comment, created_at, verified_purchase
        FROM v_product_reviews
        WHERE id = ${createdId}
      `;

      if (!review) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Не удалось загрузить созданный отзыв');
      }

      res.status(201).json({
        review: {
          id: toId(review.id),
          authorName: review.author_name,
          rating: review.rating,
          comment: review.comment,
          verifiedPurchase: review.verified_purchase,
          createdAt: review.created_at,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
