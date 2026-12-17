import 'dotenv/config';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();
const hasDb = Boolean(process.env.DATABASE_URL);

let createdRequestId: bigint | null = null;
let modifiedOrder: { id: bigint; originalStatus: string } | null = null;
let modifiedVariant: { id: bigint; originalStock: number } | null = null;
let cancelTestOrderId: bigint | null = null;

describe('Staff API auth guards', () => {
  it('returns 401 for unauthenticated access to /api/staff/orders', async () => {
    const res = await request(app).get('/api/staff/orders');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe.skipIf(!hasDb)('Staff orders, requests and stock API (PostgreSQL)', () => {
  afterAll(async () => {
    if (modifiedOrder) {
      await prisma.order.update({
        where: { id: modifiedOrder.id },
        data: { status: modifiedOrder.originalStatus },
      });
    }
    if (modifiedVariant) {
      await prisma.productVariant.update({
        where: { id: modifiedVariant.id },
        data: { stock: modifiedVariant.originalStock },
      });
    }
    if (createdRequestId) {
      await prisma.customRequest.deleteMany({ where: { id: createdRequestId } });
    }
    if (cancelTestOrderId) {
      await prisma.orderItem.deleteMany({ where: { orderId: cancelTestOrderId } });
      await prisma.order.deleteMany({ where: { id: cancelTestOrderId } });
    }
  });

  it('forbids customer role on /api/staff/orders', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });

    const res = await agent.get('/api/staff/orders');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows manager to inspect and transition order status sequentially', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/enter').send({
      email: 'manager@demo.ru',
      password: 'demo1234',
    });
    expect(login.status).toBe(200);

    const listRes = await agent.get('/api/staff/orders');
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.orders)).toBe(true);

    const order = await prisma.order.findFirst({
      where: { status: 'received' },
      orderBy: { id: 'asc' },
    });
    expect(order).not.toBeNull();
    modifiedOrder = { id: order!.id, originalStatus: order!.status };

    const badJump = await agent
      .patch(`/api/staff/orders/${order!.id.toString()}/status`)
      .send({ status: 'issued' });
    expect(badJump.status).toBe(409);
    expect(badJump.body.error.code).toBe('CONFLICT');

    const okStep = await agent
      .patch(`/api/staff/orders/${order!.id.toString()}/status`)
      .send({ status: 'printing' });
    expect(okStep.status).toBe(200);
    expect(okStep.body.order.status).toBe('printing');
  });

  it('validates quote price before changing custom request status and updates variant stock', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/enter').send({
      email: 'manager@demo.ru',
      password: 'demo1234',
    });

    const created = await prisma.customRequest.create({
      data: {
        contactEmail: 'staff-test@example.com',
        workType: 'print',
        description: 'Тестовая заявка для оценки менеджером',
        externalLink: 'https://example.com/model.stl',
        status: 'new',
      },
    });
    createdRequestId = created.id;

    const badQuote = await agent
      .patch(`/api/staff/custom-requests/${created.id.toString()}`)
      .send({ status: 'quoted' });
    expect(badQuote.status).toBe(400);
    expect(badQuote.body.error.code).toBe('VALIDATION_ERROR');

    const okQuote = await agent
      .patch(`/api/staff/custom-requests/${created.id.toString()}`)
      .send({ status: 'quoted', quotedPriceRub: 1850, staffNote: 'Готово за 3 дня в грунте' });
    expect(okQuote.status).toBe(200);
    expect(okQuote.body.request.status).toBe('quoted');
    expect(okQuote.body.request.quotedPriceRub).toBe(1850);

    const variant = await prisma.productVariant.findFirst({ orderBy: { id: 'asc' } });
    expect(variant).not.toBeNull();
    modifiedVariant = { id: variant!.id, originalStock: variant!.stock };

    const stockRes = await agent
      .patch(`/api/staff/variants/${variant!.id.toString()}/stock`)
      .send({ stock: variant!.stock + 2 });
    expect(stockRes.status).toBe(200);
    expect(stockRes.body.variant.stock).toBe(variant!.stock + 2);
  });

  it('allows manager to cancel printing order, restores stock, and locks cancelled status', async () => {
    const customer = request.agent(app);
    await customer.post('/api/auth/enter').send({
      email: 'customer@demo.ru',
      password: 'demo1234',
    });

    const variant = await prisma.productVariant.findFirstOrThrow({
      where: { stock: { gte: 2 }, product: { isActive: true } },
      orderBy: { id: 'asc' },
    });
    const initialStock = variant.stock;

    const createRes = await customer.post('/api/orders').send({
      contactEmail: 'customer@demo.ru',
      customerName: 'Алексей Смирнов',
      phone: '+7 912 000-11-22',
      deliveryMethodCode: 'pickup',
      items: [{ variantId: Number(variant.id), quantity: 2 }],
    });
    expect(createRes.status).toBe(201);
    const orderId = createRes.body.order.id as number;
    cancelTestOrderId = BigInt(orderId);

    const manager = request.agent(app);
    await manager.post('/api/auth/enter').send({
      email: 'manager@demo.ru',
      password: 'demo1234',
    });

    const toPrinting = await manager
      .patch(`/api/staff/orders/${orderId}/status`)
      .send({ status: 'printing' });
    expect(toPrinting.status).toBe(200);

    // Покупатель уже не может отменить заказ в статусе printing
    const buyerCancel = await customer.post(`/api/orders/${orderId}/cancel`);
    expect(buyerCancel.status).toBe(409);

    // Менеджер отменяет заказ -> остаток возвращается
    const staffCancel = await manager
      .patch(`/api/staff/orders/${orderId}/status`)
      .send({ status: 'cancelled' });
    expect(staffCancel.status).toBe(200);
    expect(staffCancel.body.order.status).toBe('cancelled');

    const restored = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
      select: { stock: true },
    });
    expect(restored.stock).toBe(initialStock);

    // Из cancelled переход в любой другой статус запрещён
    const reopen = await manager
      .patch(`/api/staff/orders/${orderId}/status`)
      .send({ status: 'ready' });
    expect(reopen.status).toBe(409);

    // Выданный заказ (id=1) тоже нельзя отменить
    const cancelIssued = await manager
      .patch('/api/staff/orders/1/status')
      .send({ status: 'cancelled' });
    expect(cancelIssued.status).toBe(409);
  });
});
