import 'dotenv/config';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);
let createdProductId: bigint | null = null;

describe.skipIf(!hasDb)('Staff catalog admin API (PostgreSQL)', () => {
  afterAll(async () => {
    if (createdProductId) {
      await prisma.productVariant.deleteMany({ where: { productId: createdProductId } });
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
  });

  it('forbids manager from creating, editing or hiding catalog products', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/enter').send({
      email: 'manager@demo.ru',
      password: 'demo1234',
    });

    const createRes = await agent.post('/api/staff/products').send({
      slug: 'manager-forbidden-test',
      title: 'Неразрешённый товар',
      description: 'Менеджер не должен иметь право создавать товары',
      categorySlug: 'tabletop',
      materialCode: 'resin_16k',
      variants: [
        { label: '32 мм · чистая', scaleMm: 32, isPrimed: false, priceRub: 900, stock: 2 },
      ],
    });
    expect(createRes.status).toBe(403);
    expect(createRes.body.error.code).toBe('FORBIDDEN');

    const hideRes = await agent.delete('/api/staff/products/1');
    expect(hideRes.status).toBe(403);
    expect(hideRes.body.error.code).toBe('FORBIDDEN');
  });

  it('allows admin to create, update and soft-hide a product', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/enter').send({
      email: 'admin@demo.ru',
      password: 'demo1234',
    });
    expect(login.status).toBe(200);

    const uniqueSlug = `test-automaton-${Date.now()}`;
    const createRes = await agent.post('/api/staff/products').send({
      slug: uniqueSlug,
      title: 'Автоматон-разведчик',
      description: 'Тестовая модель для проверки прав администратора.',
      categorySlug: 'scifi',
      materialCode: 'resin_16k',
      variants: [
        { label: '32 мм · чистая', scaleMm: 32, isPrimed: false, priceRub: 1150, stock: 4 },
        { label: '32 мм · грунт', scaleMm: 32, isPrimed: true, priceRub: 1350, stock: 2 },
      ],
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.product.slug).toBe(uniqueSlug);
    expect(createRes.body.product.variants).toHaveLength(2);
    createdProductId = BigInt(createRes.body.product.id);

    const publicBefore = await request(app).get(`/api/products/${uniqueSlug}`);
    expect(publicBefore.status).toBe(200);

    const [firstVariant, secondVariant] = createRes.body.product.variants;
    const patchRes = await agent.patch(`/api/staff/products/${createRes.body.product.id}`).send({
      title: 'Автоматон-разведчик v2',
      variants: [
        {
          id: firstVariant.id,
          label: '32 мм · грунт',
          scaleMm: 32,
          isPrimed: true,
          priceRub: 1400,
          stock: 6,
        },
        {
          id: secondVariant.id,
          label: '32 мм · чистая',
          scaleMm: 32,
          isPrimed: false,
          priceRub: 1200,
          stock: 3,
        },
      ],
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.product.title).toBe('Автоматон-разведчик v2');

    const deleteRes = await agent.delete(`/api/staff/products/${createRes.body.product.id}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.product.isActive).toBe(false);

    const publicAfter = await request(app).get(`/api/products/${uniqueSlug}`);
    expect(publicAfter.status).toBe(404);
  });
});
