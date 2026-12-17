import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { restoreOrderStock } from '../lib/orderStock';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { type AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';

const createOrderSchema = z.object({
  contactEmail: z.string().trim().email('Укажите корректную почту'),
  customerName: z.string().trim().min(2, 'Укажите имя получателя').max(120),
  phone: z.string().trim().min(6, 'Укажите номер телефона').max(40),
  deliveryMethodCode: z.string().trim().min(1, 'Выберите способ получения'),
  deliveryAddress: z.string().trim().max(300).optional().nullable(),
  items: z
    .array(
      z.object({
        variantId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
        quantity: z.number().int().positive().max(1000),
      }),
    )
    .min(1, 'Корзина не может быть пустой')
    .max(50, 'Слишком много позиций в одном заказе'),
});

export const ordersRouter = Router();

ordersRouter.post('/orders', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректные данные заказа',
      );
    }

    const { contactEmail, customerName, phone, deliveryMethodCode, items } = parsed.data;
    const rawAddress = parsed.data.deliveryAddress?.trim() || null;

    const deliveryMethod = await prisma.deliveryMethod.findUnique({
      where: { code: deliveryMethodCode },
    });

    if (!deliveryMethod) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Неизвестный способ получения');
    }

    if (deliveryMethod.requiresAddress && !rawAddress) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Укажите адрес для курьерской доставки');
    }

    const deliveryAddress = deliveryMethod.requiresAddress ? rawAddress : null;

    // Объединяем одинаковые variantId и сортируем по id, чтобы избежать дедлоков при параллельных UPDATE
    const mergedMap = new Map<number, number>();
    for (const item of items) {
      mergedMap.set(item.variantId, (mergedMap.get(item.variantId) ?? 0) + item.quantity);
    }
    const mergedItems = Array.from(mergedMap.entries())
      .map(([variantId, quantity]) => ({ variantId, quantity }))
      .sort((a, b) => a.variantId - b.variantId);

    const result = await prisma.$transaction(async (tx) => {
      const variantIds = mergedItems.map((item) => BigInt(item.variantId));
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: { select: { title: true, isActive: true } } },
      });

      const variantById = new Map(variants.map((variant) => [toId(variant.id), variant]));

      for (const item of mergedItems) {
        const variant = variantById.get(item.variantId);
        if (!variant || !variant.product.isActive) {
          throw new AppError(409, 'CONFLICT', 'Одна из выбранных моделей недоступна для заказа');
        }

        const updatedRows = await tx.$executeRaw`
          UPDATE product_variants
          SET stock = stock - ${item.quantity}
          WHERE id = ${variant.id} AND stock >= ${item.quantity}
        `;

        if (updatedRows === 0) {
          const fresh = await tx.productVariant.findUnique({
            where: { id: variant.id },
            select: { stock: true },
          });
          throw new AppError(409, 'INSUFFICIENT_STOCK', 'Недостаточно остатка на складе', {
            variantId: item.variantId,
            available: fresh?.stock ?? 0,
          });
        }
      }

      const order = await tx.order.create({
        data: {
          userId: req.auth ? BigInt(req.auth.userId) : null,
          contactEmail: contactEmail.trim().toLowerCase(),
          customerName,
          phone,
          deliveryMethodCode: deliveryMethod.code,
          deliveryAddress,
          deliveryRub: deliveryMethod.currentPriceRub,
          status: 'received',
          items: {
            create: mergedItems.map((item) => {
              const variant = variantById.get(item.variantId)!;
              return {
                variantId: variant.id,
                quantity: item.quantity,
                unitPriceRub: variant.priceRub,
              };
            }),
          },
        },
        include: {
          items: {
            include: {
              variant: { include: { product: { select: { title: true, slug: true } } } },
            },
          },
        },
      });

      const subtotalRub = order.items.reduce(
        (sum, item) => sum + item.quantity * item.unitPriceRub,
        0,
      );

      return {
        id: toId(order.id),
        status: order.status,
        deliveryMethodCode: order.deliveryMethodCode,
        deliveryAddress: order.deliveryAddress,
        deliveryRub: order.deliveryRub,
        subtotalRub,
        totalRub: subtotalRub + order.deliveryRub,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          variantId: toId(item.variantId),
          productSlug: item.variant.product.slug,
          productTitle: item.variant.product.title,
          variantLabel: item.variant.label,
          quantity: item.quantity,
          unitPriceRub: item.unitPriceRub,
        })),
      };
    });

    res.status(201).json({ order: result });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/orders/my', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: BigInt(req.auth!.userId) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        items: {
          include: {
            variant: { include: { product: { select: { title: true, slug: true } } } },
          },
        },
      },
    });

    res.json({
      orders: orders.map((order) => {
        const subtotalRub = order.items.reduce(
          (sum, item) => sum + item.quantity * item.unitPriceRub,
          0,
        );

        return {
          id: toId(order.id),
          status: order.status,
          deliveryMethodCode: order.deliveryMethodCode,
          deliveryAddress: order.deliveryAddress,
          deliveryRub: order.deliveryRub,
          subtotalRub,
          totalRub: subtotalRub + order.deliveryRub,
          createdAt: order.createdAt,
          items: order.items.map((item) => ({
            variantId: toId(item.variantId),
            productSlug: item.variant.product.slug,
            productTitle: item.variant.product.title,
            variantLabel: item.variant.label,
            quantity: item.quantity,
            unitPriceRub: item.unitPriceRub,
          })),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/orders/:id/cancel', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const rawId = req.params.id;
    if (!/^\d+$/.test(rawId)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Некорректный идентификатор заказа');
    }
    const orderId = BigInt(rawId);
    if (orderId <= 0n || orderId > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Некорректный идентификатор заказа');
    }

    const userId = BigInt(req.auth!.userId);

    const cancelled = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        select: { id: true, userId: true, status: true },
      });

      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'Заказ не найден');
      }

      if (existing.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'Нельзя отменить чужой заказ');
      }

      if (existing.status !== 'received') {
        throw new AppError(
          409,
          'CONFLICT',
          'Отменить заказ самостоятельно можно только пока он в статусе «Принят»',
        );
      }

      const updated = await tx.order.updateMany({
        where: { id: orderId, userId, status: 'received' },
        data: { status: 'cancelled' },
      });

      if (updated.count === 0) {
        throw new AppError(409, 'CONFLICT', 'Статус заказа уже изменился, обновите страницу');
      }

      await restoreOrderStock(tx, orderId);

      return { id: toId(orderId), status: 'cancelled' as const };
    });

    res.json({ order: cancelled });
  } catch (err) {
    next(err);
  }
});
