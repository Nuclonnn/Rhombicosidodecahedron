import 'dotenv/config';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);

describe('orders validation', () => {
  it('rejects empty cart with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/orders').send({
      contactEmail: 'buyer@example.com',
      customerName: 'Иван',
      phone: '+7 912 000-00-00',
      deliveryMethodCode: 'pickup',
      items: [],
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe.runIf(hasDb)('orders API and stock transaction (PostgreSQL)', () => {
  let createdOrderId: number | null = null;
  let deductedVariantId: number | null = null;
  let stockRestored = false;

  afterAll(async () => {
    if (createdOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: BigInt(createdOrderId) } });
      await prisma.order.deleteMany({ where: { id: BigInt(createdOrderId) } });
    }
    if (deductedVariantId && !stockRestored) {
      await prisma.productVariant.update({
        where: { id: BigInt(deductedVariantId) },
        data: { stock: { increment: 1 } },
      });
    }
  });

  it('creates courier order with DB prices and deducts stock, then rejects over-stock order with 409', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });

    const knight = await request(app).get('/api/products/stranger-knight');
    const lowStockVariant = knight.body.product.variants.find(
      (v: { scaleMm: number; isPrimed: boolean }) => v.scaleMm === 50 && v.isPrimed,
    );
    expect(lowStockVariant.stock).toBe(1);

    const failRes = await agent.post('/api/orders').send({
      contactEmail: 'customer@demo.ru',
      customerName: 'Алексей Смирнов',
      phone: '+7 912 000-11-22',
      deliveryMethodCode: 'courier',
      deliveryAddress: 'г. Пермь, ул. Ленина, 50',
      items: [{ variantId: lowStockVariant.id, quantity: 2 }],
    });

    expect(failRes.status).toBe(409);
    expect(failRes.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(failRes.body.error.details).toEqual({
      variantId: lowStockVariant.id,
      available: 1,
    });

    const okRes = await agent.post('/api/orders').send({
      contactEmail: 'customer@demo.ru',
      customerName: 'Алексей Смирнов',
      phone: '+7 912 000-11-22',
      deliveryMethodCode: 'courier',
      deliveryAddress: 'г. Пермь, ул. Ленина, 50',
      items: [{ variantId: lowStockVariant.id, quantity: 1 }],
    });

    expect(okRes.status).toBe(201);
    expect(okRes.body.order.subtotalRub).toBe(1490);
    expect(okRes.body.order.deliveryRub).toBe(350);
    expect(okRes.body.order.totalRub).toBe(1840);
    createdOrderId = okRes.body.order.id;
    deductedVariantId = lowStockVariant.id;

    const myOrders = await agent.get('/api/orders/my');
    expect(myOrders.status).toBe(200);
    expect(myOrders.body.orders.some((o: { id: number }) => o.id === okRes.body.order.id)).toBe(true);

    // Покупатель отменяет свой заказ в статусе received -> остаток возвращается
    const cancelRes = await agent.post(`/api/orders/${okRes.body.order.id}/cancel`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.order.status).toBe('cancelled');
    stockRestored = true;

    const afterCancel = await prisma.productVariant.findUnique({
      where: { id: BigInt(lowStockVariant.id) },
      select: { stock: true },
    });
    expect(afterCancel?.stock).toBe(1);

    // Повторная отмена отклоняется (409 CONFLICT), остаток не удваивается
    const dupCancel = await agent.post(`/api/orders/${okRes.body.order.id}/cancel`);
    expect(dupCancel.status).toBe(409);
    expect(dupCancel.body.error.code).toBe('CONFLICT');

    const afterDup = await prisma.productVariant.findUnique({
      where: { id: BigInt(lowStockVariant.id) },
      select: { stock: true },
    });
    expect(afterDup?.stock).toBe(1);

    // Заказ в статусе issued отменить нельзя
    const issuedCancel = await agent.post('/api/orders/1/cancel');
    expect(issuedCancel.status).toBe(409);
  });
});
