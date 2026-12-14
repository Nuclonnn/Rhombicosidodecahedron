import 'dotenv/config';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);

describe('catalog validation', () => {
  it('rejects unsupported sort value with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/products?sort=random');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe.runIf(hasDb)('catalog API (PostgreSQL)', () => {
  it('returns all 5 studio categories', async () => {
    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(200);
    expect(res.body.categories).toHaveLength(5);
    expect(res.body.categories.map((c: { slug: string }) => c.slug)).toContain('tabletop');
  });

  it('filters products by category and sorts by price ascending', async () => {
    const res = await request(app).get('/api/products?category=tabletop&sort=price_asc');

    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThanOrEqual(2);
    const prices = res.body.products.map((p: { minPriceRub: number }) => p.minPriceRub);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('returns product card by slug and 404 for unknown slug', async () => {
    const okRes = await request(app).get('/api/products/stranger-knight');
    expect(okRes.status).toBe(200);
    expect(okRes.body.product.variants.length).toBe(3);

    const missingRes = await request(app).get('/api/products/no-such-model');
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('NOT_FOUND');
  });
});
