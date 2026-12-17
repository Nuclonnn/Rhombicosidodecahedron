import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { restoreOrderStock } from '../lib/orderStock';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';
import { requireAuth, requireRole } from '../middleware/auth';

const ORDER_STATUS_SEQUENCE = ['received', 'printing', 'ready', 'issued'] as const;
const ORDER_STATUS_VALUES = [...ORDER_STATUS_SEQUENCE, 'cancelled'] as const;
type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];
type ActiveOrderStatus = (typeof ORDER_STATUS_SEQUENCE)[number];

const REQUEST_STATUS_VALUES = ['new', 'quoted', 'in_progress', 'done'] as const;

const orderStatusQuerySchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES).optional(),
});

const patchOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES, {
    errorMap: () => ({ message: 'Неизвестный статус заказа' }),
  }),
});

const requestStatusQuerySchema = z.object({
  status: z.enum(REQUEST_STATUS_VALUES).optional(),
});

const patchCustomRequestSchema = z.object({
  status: z.enum(REQUEST_STATUS_VALUES).optional(),
  quotedPriceRub: z
    .number()
    .int()
    .positive('Цена должна быть больше нуля')
    .max(10_000_000)
    .nullable()
    .optional(),
  staffNote: z
    .string()
    .trim()
    .max(1000, 'Комментарий не должен превышать 1000 символов')
    .nullable()
    .optional(),
});

const patchVariantStockSchema = z.object({
  stock: z
    .number()
    .int('Остаток должен быть целым числом')
    .min(0, 'Остаток не может быть отрицательным')
    .max(100_000, 'Слишком большое значение остатка'),
});

const variantInputSchema = z.object({
  id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
  label: z.string().trim().min(2, 'Укажите название комплектации').max(120),
  scaleMm: z.number().int().min(5, 'Масштаб должен быть не меньше 5 мм').max(1000),
  isPrimed: z.boolean(),
  priceRub: z.number().int().positive('Цена должна быть больше нуля').max(1_000_000),
  stock: z.number().int().min(0, 'Остаток не может быть отрицательным').max(100_000),
});

const createProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, 'Укажите slug модели (латиница, цифры, дефис)')
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug может содержать только строчную латиницу, цифры и дефис'),
  title: z.string().trim().min(2, 'Укажите название модели').max(160),
  description: z.string().trim().min(5, 'Укажите описание модели').max(2000),
  categorySlug: z.string().trim().min(1, 'Выберите категорию'),
  materialCode: z.string().trim().min(1, 'Выберите материал'),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional().default(true),
  variants: z.array(variantInputSchema).min(1, 'Добавьте хотя бы одну комплектацию').max(20),
});

const patchProductSchema = z.object({
  title: z.string().trim().min(2, 'Название слишком короткое').max(160).optional(),
  description: z.string().trim().min(5, 'Описание слишком короткое').max(2000).optional(),
  categorySlug: z.string().trim().min(1).optional(),
  materialCode: z.string().trim().min(1).optional(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional(),
  variants: z
    .array(variantInputSchema)
    .min(1, 'Добавьте хотя бы одну комплектацию')
    .max(20)
    .optional(),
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

function normalizeImageUrl(raw: string | null | undefined): string | null | undefined {
  if (raw === undefined) {
    return undefined;
  }
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    // handled below
  }
  throw new AppError(
    400,
    'VALIDATION_ERROR',
    'Адрес изображения должен начинаться с /, http:// или https://',
  );
}

function assertUniqueVariantKeys(variants: Array<{ scaleMm: number; isPrimed: boolean }>) {
  const seen = new Set<string>();
  for (const variant of variants) {
    const key = `${variant.scaleMm}:${variant.isPrimed ? '1' : '0'}`;
    if (seen.has(key)) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'У одной модели не может быть двух комплектаций с одинаковым масштабом и грунтом',
      );
    }
    seen.add(key);
  }
}

function isOrderTransitionAllowed(current: OrderStatus, next: OrderStatus): boolean {
  if (current === next) {
    return true;
  }
  if (current === 'issued' || current === 'cancelled') {
    return false;
  }
  if (next === 'cancelled') {
    return true;
  }
  const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(current as ActiveOrderStatus);
  const nextIndex = ORDER_STATUS_SEQUENCE.indexOf(next as ActiveOrderStatus);
  return Math.abs(nextIndex - currentIndex) === 1;
}

function serializeStaffProduct(product: {
  id: bigint;
  slug: string;
  title: string;
  description: string;
  imageUrl: string | null;
  isActive: boolean;
  category: { slug: string; name: string };
  material: { code: string; name: string };
  variants: Array<{
    id: bigint;
    label: string;
    scaleMm: number;
    isPrimed: boolean;
    priceRub: number;
    stock: number;
  }>;
}) {
  return {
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
  };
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
          : currentStatus === 'cancelled'
            ? 'Отменённый заказ нельзя перевести в другой статус'
            : 'Статус заказа можно переводить только на соседний шаг (или отменить)';
      throw new AppError(409, 'CONFLICT', message);
    }

    if (currentStatus !== nextStatus) {
      if (nextStatus === 'cancelled') {
        await prisma.$transaction(async (tx) => {
          const result = await tx.order.updateMany({
            where: { id: orderId, status: currentStatus },
            data: { status: 'cancelled' },
          });

          if (result.count === 0) {
            throw new AppError(
              409,
              'CONFLICT',
              'Статус заказа был изменён другим сотрудником, обновите список',
            );
          }

          await restoreOrderStock(tx, orderId);
        });
      } else {
        const result = await prisma.order.updateMany({
          where: { id: orderId, status: currentStatus },
          data: { status: nextStatus },
        });

        if (result.count === 0) {
          throw new AppError(
            409,
            'CONFLICT',
            'Статус заказа был изменён другим сотрудником, обновите список',
          );
        }
      }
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
      products: products.map(serializeStaffProduct),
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

staffRouter.post('/staff/products', requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректные данные товара',
      );
    }

    const data = parsed.data;
    const imageUrl = normalizeImageUrl(data.imageUrl) ?? null;
    assertUniqueVariantKeys(data.variants);

    const [category, material] = await Promise.all([
      prisma.category.findUnique({ where: { slug: data.categorySlug } }),
      prisma.material.findUnique({ where: { code: data.materialCode } }),
    ]);

    if (!category) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Указанная категория не найдена');
    }
    if (!material) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Указанный материал не найден');
    }

    const created = await prisma.product.create({
      data: {
        slug: data.slug,
        title: data.title,
        description: data.description,
        imageUrl,
        isActive: data.isActive,
        categoryId: category.id,
        materialId: material.id,
        variants: {
          create: data.variants.map((variant) => ({
            label: variant.label,
            scaleMm: variant.scaleMm,
            isPrimed: variant.isPrimed,
            priceRub: variant.priceRub,
            stock: variant.stock,
          })),
        },
      },
      include: {
        category: true,
        material: true,
        variants: { orderBy: [{ scaleMm: 'asc' }, { isPrimed: 'asc' }, { id: 'asc' }] },
      },
    });

    res.status(201).json({ product: serializeStaffProduct(created) });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      next(new AppError(409, 'CONFLICT', 'Модель с таким slug или комплектацией уже существует'));
      return;
    }
    next(err);
  }
});

staffRouter.patch('/staff/products/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const productId = parsePositiveId(req.params.id, 'товара');
    const parsed = patchProductSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Некорректные данные обновления товара',
      );
    }

    const data = parsed.data;
    const imageUrl = normalizeImageUrl(data.imageUrl);
    if (data.variants) {
      assertUniqueVariantKeys(data.variants);
    }

    const existing = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: { select: { id: true } } },
    });

    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Товар не найден');
    }

    let categoryId: bigint | undefined;
    if (data.categorySlug) {
      const category = await prisma.category.findUnique({ where: { slug: data.categorySlug } });
      if (!category) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Указанная категория не найдена');
      }
      categoryId = category.id;
    }

    let materialId: bigint | undefined;
    if (data.materialCode) {
      const material = await prisma.material.findUnique({ where: { code: data.materialCode } });
      if (!material) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Указанный материал не найден');
      }
      materialId = material.id;
    }

    const existingVariantIds = new Set(existing.variants.map((v) => toId(v.id)));
    if (data.variants) {
      const seenVariantIds = new Set<number>();
      for (const variant of data.variants) {
        if (variant.id !== undefined) {
          if (seenVariantIds.has(variant.id)) {
            throw new AppError(400, 'VALIDATION_ERROR', 'Обнаружен дубликат идентификатора комплектации');
          }
          seenVariantIds.add(variant.id);
          if (!existingVariantIds.has(variant.id)) {
            throw new AppError(
              400,
              'VALIDATION_ERROR',
              'Комплектация не принадлежит выбранному товару',
            );
          }
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(categoryId !== undefined ? { categoryId } : {}),
          ...(materialId !== undefined ? { materialId } : {}),
          ...(imageUrl !== undefined ? { imageUrl } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });

      if (data.variants) {
        const toUpdate = data.variants.filter(
          (variant): variant is typeof variant & { id: number } => variant.id !== undefined,
        );
        const toCreate = data.variants.filter((variant) => variant.id === undefined);

        // Двухфазное обновление: временный сдвиг scaleMm исключает ложный конфликт UNIQUE при обмене параметров
        for (let i = 0; i < toUpdate.length; i += 1) {
          await tx.productVariant.update({
            where: { id: BigInt(toUpdate[i].id) },
            data: { scaleMm: 1_000_000 + i },
          });
        }

        for (const variant of toUpdate) {
          await tx.productVariant.update({
            where: { id: BigInt(variant.id) },
            data: {
              label: variant.label,
              scaleMm: variant.scaleMm,
              isPrimed: variant.isPrimed,
              priceRub: variant.priceRub,
              stock: variant.stock,
            },
          });
        }

        for (const variant of toCreate) {
          await tx.productVariant.create({
            data: {
              productId,
              label: variant.label,
              scaleMm: variant.scaleMm,
              isPrimed: variant.isPrimed,
              priceRub: variant.priceRub,
              stock: variant.stock,
            },
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id: productId },
        include: {
          category: true,
          material: true,
          variants: { orderBy: [{ scaleMm: 'asc' }, { isPrimed: 'asc' }, { id: 'asc' }] },
        },
      });
    });

    res.json({ product: serializeStaffProduct(updated) });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      next(
        new AppError(
          409,
          'CONFLICT',
          'Комплектация с таким масштабом и типом грунта уже существует у этой модели',
        ),
      );
      return;
    }
    next(err);
  }
});

staffRouter.delete('/staff/products/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const productId = parsePositiveId(req.params.id, 'товара');

    const existing = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Товар не найден');
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: { isActive: false },
      select: { id: true, isActive: true },
    });

    res.json({
      product: {
        id: toId(updated.id),
        isActive: updated.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
});
