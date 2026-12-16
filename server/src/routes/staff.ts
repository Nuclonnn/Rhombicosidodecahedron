import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { requireAuth, requireRole } from '../middleware/auth';

const ORDER_STATUS_SEQUENCE = ['received', 'printing', 'ready', 'issued'] as const;
type OrderStatus = (typeof ORDER_STATUS_SEQUENCE)[number];

const REQUEST_STATUS_VALUES = ['new', 'quoted', 'in_progress', 'done'] as const;

const orderStatusQuerySchema = z.object({
  status: z.enum(ORDER_STATUS_SEQUENCE).optional(),
});

const patchOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_SEQUENCE, {
    errorMap: () => ({ message: 'Неизвестный статус заказа' }),
  }),
});

const requestStatusQuerySchema = z.object({
  status: z.enum(REQUEST_STATUS_VALUES).optional(),
});

const patchCustomRequestSchema = z.object({
  status: z.enum(REQUEST_STATUS_VALUES).optional(),
  quotedPriceRub: z.number().int().positive('Цена должна быть больше нуля').max(10_000_000).nullable().optional(),
  staffNote: z.string().trim().max(1000, 'Комментарий не должен превышать 1000 символов').nullable().optional(),
});

const patchVariantStockSchema = z.object({
  stock: z
    .number()
    .int('Остаток должен быть целым числом')
    .min(0, 'Остаток не может быть отрицательным')
    .max(100_000, 'Слишком большое значение остатка'),
});

function parsePositiveId(raw: string, label: string): bigint {
  if (!/^\d+$/.test(raw)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Некорректный идентификатор ${label}`);
  }
  const value = BigInt(raw);
  if (value <= 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new AppError(400, 'VALIDATION_ERROR', `Некорректный идентификатор ${label}`);
  }
  return value;
}

function isOrderTransitionAllowed(current: OrderStatus, next: OrderStatus): boolean {
  if (current === next) {
    return true;
  }
  if (current === 'issued') {
    return false;
  }
  const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(current);
  const nextIndex = ORDER_STATUS_SEQUENCE.indexOf(next);
  return Math.abs(nextIndex - currentIndex) === 1;
}

export const staffRouter = Router();

staffRouter.use('/staff', requireAuth, requireRole('manager', 'admin'));

staffRouter.get('/staff/orders', async (req, res, next) => {
  try {
    const parsed = orderStatusQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Неверный фильтр статуса заказа');
    }

    const orders = await prisma.order.findMany({
      where: parsed.data.status ? { status: parsed.data.status } : undefined,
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
          customerName: order.customerName,
          contactEmail: order.contactEmail,
          phone: order.phone,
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

staffRouter.patch('/staff/orders/:id/status', async (req, res, next) => {
  try {
    const orderId = parsePositiveId(req.params.id, 'заказа');
    const parsed = patchOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректный статус заказа',
      );
    }

    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Заказ не найден');
    }

    const currentStatus = existing.status as OrderStatus;
    const nextStatus = parsed.data.status;

    if (!isOrderTransitionAllowed(currentStatus, nextStatus)) {
      const message =
        currentStatus === 'issued'
          ? 'Выданный заказ нельзя перевести в другой статус'
          : 'Статус заказа можно переводить только на соседний шаг';
      throw new AppError(409, 'CONFLICT', message);
    }

    const result = await prisma.order.updateMany({
      where: { id: orderId, status: currentStatus },
      data: { status: nextStatus },
    });

    if (result.count === 0) {
      throw new AppError(409, 'CONFLICT', 'Статус заказа был изменён другим сотрудником, обновите список');
    }

    res.json({
      order: {
        id: toId(orderId),
        status: nextStatus,
      },
    });
  } catch (err) {
    next(err);
  }
});

staffRouter.get('/staff/custom-requests', async (req, res, next) => {
  try {
    const parsed = requestStatusQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Неверный фильтр статуса заявки');
    }

    const rows = await prisma.customRequest.findMany({
      where: parsed.data.status ? { status: parsed.data.status } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    res.json({
      requests: rows.map((row) => ({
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
      })),
    });
  } catch (err) {
    next(err);
  }
});

staffRouter.patch('/staff/custom-requests/:id', async (req, res, next) => {
  try {
    const requestId = parsePositiveId(req.params.id, 'заявки');
    const parsed = patchCustomRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректные данные заявки',
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.customRequest.findUnique({
        where: { id: requestId },
      });

      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'Заявка не найдена');
      }

      const nextStatus = parsed.data.status ?? existing.status;
      const nextPrice =
        parsed.data.quotedPriceRub !== undefined
          ? parsed.data.quotedPriceRub
          : existing.quotedPriceRub;
      const normalizedNote =
        parsed.data.staffNote === undefined
          ? existing.staffNote
          : parsed.data.staffNote && parsed.data.staffNote.trim().length > 0
            ? parsed.data.staffNote.trim()
            : null;

      if (nextStatus !== 'new' && (nextPrice == null || nextPrice <= 0)) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Чтобы перевести заявку из статуса «Новая», укажите цену больше нуля',
        );
      }

      return tx.customRequest.update({
        where: { id: requestId },
        data: {
          status: nextStatus,
          quotedPriceRub: nextPrice,
          staffNote: normalizedNote,
        },
      });
    });

    res.json({
      request: {
        id: toId(updated.id),
        contactEmail: updated.contactEmail,
        workType: updated.workType,
        description: updated.description,
        fileUrl: updated.fileUrl,
        externalLink: updated.externalLink,
        status: updated.status,
        quotedPriceRub: updated.quotedPriceRub,
        staffNote: updated.staffNote,
        createdAt: updated.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

staffRouter.get('/staff/products', async (_req, res, next) => {
  try {
    const [products, categories, materials] = await Promise.all([
      prisma.product.findMany({
        orderBy: { id: 'asc' },
        include: {
          category: true,
          material: true,
          variants: { orderBy: [{ scaleMm: 'asc' }, { isPrimed: 'asc' }, { id: 'asc' }] },
        },
      }),
      prisma.category.findMany({ orderBy: { id: 'asc' } }),
      prisma.material.findMany({ orderBy: { id: 'asc' } }),
    ]);

    res.json({
      products: products.map((product) => ({
        id: toId(product.id),
        slug: product.slug,
        title: product.title,
        description: product.description,
        imageUrl: product.imageUrl,
        isActive: product.isActive,
        category: {
          slug: product.category.slug,
          name: product.category.name,
        },
        material: {
          code: product.material.code,
          name: product.material.name,
        },
        variants: product.variants.map((variant) => ({
          id: toId(variant.id),
          label: variant.label,
          scaleMm: variant.scaleMm,
          isPrimed: variant.isPrimed,
          priceRub: variant.priceRub,
          stock: variant.stock,
        })),
      })),
      categories: categories.map((cat) => ({
        id: toId(cat.id),
        slug: cat.slug,
        name: cat.name,
      })),
      materials: materials.map((mat) => ({
        id: toId(mat.id),
        code: mat.code,
        name: mat.name,
      })),
    });
  } catch (err) {
    next(err);
  }
});

staffRouter.patch('/staff/variants/:id/stock', async (req, res, next) => {
  try {
    const variantId = parsePositiveId(req.params.id, 'комплектации');
    const parsed = patchVariantStockSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректное значение остатка',
      );
    }

    const existing = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Комплектация не найдена');
    }

    const updated = await prisma.productVariant.update({
      where: { id: variantId },
      data: { stock: parsed.data.stock },
    });

    res.json({
      variant: {
        id: toId(updated.id),
        productId: toId(updated.productId),
        label: updated.label,
        scaleMm: updated.scaleMm,
        isPrimed: updated.isPrimed,
        priceRub: updated.priceRub,
        stock: updated.stock,
      },
    });
  } catch (err) {
    next(err);
  }
});
