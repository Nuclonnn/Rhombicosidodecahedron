import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import {
  SESSION_COOKIE_NAME,
  type UserRole,
  getSessionCookieOptions,
  signSessionToken,
} from '../lib/jwt';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { type AuthenticatedRequest, optionalAuth } from '../middleware/auth';

const enterSchema = z.object({
  email: z.string().trim().email('Укажите корректную почту'),
  password: z
    .string()
    .min(6, 'Пароль должен быть не короче 6 символов')
    .max(72, 'Пароль не должен превышать 72 символа'),
  guestFavourites: z
    .array(z.number().int().positive().max(Number.MAX_SAFE_INTEGER))
    .max(100)
    .optional()
    .default([]),
});

export const authRouter = Router();

authRouter.post('/auth/enter', async (req, res, next) => {
  try {
    const parsed = enterSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректные данные входа',
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const { password, guestFavourites } = parsed.data;

    let user = await prisma.user.findUnique({ where: { email } });
    let isNewUser = false;

    if (user) {
      const passwordOk = await bcrypt.compare(password, user.passwordHash);
      if (!passwordOk) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Неверный пароль для этой почты');
      }
    } else {
      const passwordHash = await bcrypt.hash(password, 10);
      const defaultName = email.split('@')[0] || 'Покупатель';
      try {
        user = await prisma.user.create({
          data: {
            email,
            passwordHash,
            name: defaultName,
            role: 'customer',
          },
        });
        isNewUser = true;
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new AppError(409, 'CONFLICT', 'Повторите вход: аккаунт уже создаётся');
        }
        throw err;
      }
    }

    const [ordersResult, requestsResult] = await Promise.all([
      prisma.order.updateMany({
        where: {
          userId: null,
          contactEmail: { equals: email, mode: 'insensitive' },
        },
        data: { userId: user.id },
      }),
      prisma.customRequest.updateMany({
        where: {
          userId: null,
          contactEmail: { equals: email, mode: 'insensitive' },
        },
        data: { userId: user.id },
      }),
    ]);

    let migratedFavourites = 0;
    if (guestFavourites.length > 0) {
      const uniqueIds = Array.from(new Set(guestFavourites)).map((id) => BigInt(id));
      const existingProducts = await prisma.product.findMany({
        where: { id: { in: uniqueIds }, isActive: true },
        select: { id: true },
      });

      if (existingProducts.length > 0) {
        const created = await prisma.favourite.createMany({
          data: existingProducts.map((product) => ({
            userId: user.id,
            productId: product.id,
          })),
          skipDuplicates: true,
        });
        migratedFavourites = created.count;
      }
    }

    const role = user.role as UserRole;
    const token = signSessionToken({
      userId: toId(user.id),
      email: user.email,
      role,
    });

    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.json({
      user: {
        id: toId(user.id),
        email: user.email,
        name: user.name,
        role,
      },
      isNewUser,
      migrated: {
        orders: ordersResult.count,
        customRequests: requestsResult.count,
        favourites: migratedFavourites,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/auth/me', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.auth) {
      res.json({ user: null });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: BigInt(req.auth.userId) },
    });

    if (!user) {
      res.json({ user: null });
      return;
    }

    res.json({
      user: {
        id: toId(user.id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/logout', (_req, res) => {
  const clearOptions = { ...getSessionCookieOptions() };
  delete clearOptions.maxAge;
  res.clearCookie(SESSION_COOKIE_NAME, clearOptions);
  res.json({ ok: true });
});
