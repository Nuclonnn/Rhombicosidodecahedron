import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { toId } from '../lib/serialize';

const catalogQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  material: z.string().trim().optional(),
  sort: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(['popular', 'price_asc', 'price_desc']).optional().default('popular'),
  ),
});

export const catalogRouter = Router();

catalogRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { id: 'asc' },
    });

    res.json({
      categories: categories.map((cat) => ({
        id: toId(cat.id),
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
      })),
    });
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/products', async (req, res, next) => {
  try {
    const parsed = catalogQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Неверные параметры фильтрации каталога');
    }

    const { q, category, material, sort } = parsed.data;

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(category ? { category: { slug: category } } : {}),
        ...(material ? { material: { code: material } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        material: true,
        variants: { orderBy: [{ priceRub: 'asc' }, { id: 'asc' }] },
      },
      orderBy: { id: 'asc' },
    });

    const mapped = products.map((product) => {
      const minPriceRub =
        product.variants.length > 0
          ? Math.min(...product.variants.map((variant) => variant.priceRub))
          : 0;

      return {
        id: toId(product.id),
        slug: product.slug,
        title: product.title,
        description: product.description,
        imageUrl: product.imageUrl,
        category: {
          slug: product.category.slug,
          name: product.category.name,
        },
        material: {
          code: product.material.code,
          name: product.material.name,
        },
        minPriceRub,
        inStock: product.variants.some((variant) => variant.stock > 0),
        variants: product.variants.map((variant) => ({
          id: toId(variant.id),
          label: variant.label,
          scaleMm: variant.scaleMm,
          isPrimed: variant.isPrimed,
          priceRub: variant.priceRub,
          stock: variant.stock,
        })),
      };
    });

    if (sort === 'price_asc') {
      mapped.sort((a, b) => a.minPriceRub - b.minPriceRub);
    } else if (sort === 'price_desc') {
      mapped.sort((a, b) => b.minPriceRub - a.minPriceRub);
    }

    res.json({ products: mapped });
  } catch (err) {
    next(err);
  }
});

catalogRouter.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, isActive: true },
      include: {
        category: true,
        material: true,
        variants: { orderBy: [{ scaleMm: 'asc' }, { isPrimed: 'asc' }] },
      },
    });

    if (!product) {
      throw new AppError(404, 'NOT_FOUND', 'Модель не найдена');
    }

    res.json({
      product: {
        id: toId(product.id),
        slug: product.slug,
        title: product.title,
        description: product.description,
        imageUrl: product.imageUrl,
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
      },
    });
  } catch (err) {
    next(err);
  }
});
